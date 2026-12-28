import json
from xml.etree import ElementTree
from zipfile import BadZipFile, ZipFile
from datetime import date, time, timedelta
import os
from contextlib import nullcontext
import secrets
from decimal import Decimal, InvalidOperation
from uuid import UUID

from django.contrib.auth.hashers import make_password
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as Invalid
from django.core.files.storage import default_storage
from django.core.validators import validate_email
from django.db import transaction, IntegrityError
from django.db.models import Avg
from django.http import FileResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework.decorators import api_view
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response

from . import models as m
from .views import scope
from . import learning
from .reminders import remind_student


@api_view(["GET"])
def summary(request):
    from .urls import router

    remind_student(request.user)
    data = {}
    for key, view, _ in router.registry:
        if key == "document-chunks":
            continue
        rows = scope(request.user, view.queryset.all())
        order = "created_at" if hasattr(rows.model, "created_at") else "pk"
        data[key] = view.serializer_class(
            rows.order_by(order), many=True, context={"request": request}
        ).data
    data["counts"] = {key.replace("-", "_"): len(rows) for key, rows in data.items()}
    data["counts"]["chunks"] = scope(
        request.user, m.DocumentChunk.objects.all()
    ).count()
    data["ai_enabled"] = learning.enabled() and (request.user.role.name.upper() == "STUDENT" or os.getenv("AI_LOCAL_QWEN") != "1")
    return Response(data)


@api_view(["GET"])
def download(request, pk):
    material = get_object_or_404(
        scope(request.user, m.LearningMaterial.objects.all()), pk=pk
    )
    path = f"materials/{pk}.{material.file_type}"
    if not default_storage.exists(path):
        raise ValidationError("Tệp không có trên máy chủ.")
    return FileResponse(
        default_storage.open(path),
        as_attachment=True,
        filename=material.title + "." + material.file_type,
    )


@api_view(["GET"])
def submission_file(request, pk):
    item = get_object_or_404(scope(request.user, m.Submission.objects.all()), pk=pk)
    path = f"submissions/{pk}"
    if not item.content_url or not default_storage.exists(path):
        from django.http import Http404
        raise Http404()
    if request.query_params.get("preview") == "docx" and item.answers_json["filename"].lower().endswith(".docx"):
        try:
            with default_storage.open(path) as stream, ZipFile(stream) as archive:
                with archive.open("word/document.xml") as document:
                    xml = document.read(8_000_001)
            if len(xml) > 8_000_000 or b"<!DOCTYPE" in xml or b"\x00" in xml:
                raise ValidationError("Không thể xem trước tài liệu này.")
            root = ElementTree.fromstring(xml)
            lines = []
            for node in root.iter():
                tag = node.tag.split("}")[-1]
                if tag == "t" and node.text:
                    lines.append(node.text)
                elif tag in ("p", "br", "cr"):
                    lines.append("\n")
                elif tag == "tab":
                    lines.append("\t")
            return Response({"text": "".join(lines).strip()})
        except (BadZipFile, KeyError, RuntimeError, ElementTree.ParseError, LookupError, ValueError, OSError):
            raise ValidationError("Không đọc được nội dung Word.")
    return FileResponse(default_storage.open(path), as_attachment=True,
                        filename=item.answers_json["filename"], content_type="application/octet-stream")


def save_submission(assignment, student, request, *, answers=None, score=None, feedback=None):
    text = request.data.get("text", "")
    if not isinstance(text, str) or len(text) > 20000:
        raise ValidationError("Bài làm tối đa 20.000 ký tự.")
    file = request.FILES.get("file")
    if answers is None and not text.strip() and not file:
        raise ValidationError("Nhập bài làm hoặc đính kèm tệp trước khi nộp.")
    item = m.Submission(assignment=assignment, student=student, score=score, ai_feedback=feedback,
                        status="submitted" if answers is None else "graded",
                        answers_json=dict(answers or {}))
    if text.strip():
        item.answers_json["text"] = text.strip()
    if file:
        ext = os.path.splitext(file.name)[1].lower()
        if ext not in {".pdf", ".docx", ".txt", ".png", ".jpg", ".jpeg"} or file.size > 10 * 1024 * 1024:
            raise ValidationError("Chỉ nhận PDF, DOCX, TXT, PNG, JPG tối đa 10 MB.")
        item.answers_json["filename"] = file.name
        item.content_url = f"/api/submission-file/{item.pk}/"
    item.save()
    student.received_alerts.filter(alert_type="deadline", target_id=assignment.pk, is_read=False).update(is_read=True)
    update_progress(student, assignment.class_room)
    if file:
        default_storage.save(f"submissions/{item.pk}", file)
    return item


def update_progress(student, room):
    work = m.Submission.objects.filter(student=student, assignment__class_room=room)
    average = work.aggregate(a=Avg("score"))["a"]
    total = room.assignments.exclude(exam_kind__in=["test", "exam"], opens_at=None).count()
    rate = round(100 * work.values("assignment").distinct().count() / max(total, 1), 2)
    overdue = (
        room.assignments.filter(due_date__lt=timezone.now())
        .exclude(pk__in=work.values("assignment"))
        .exists()
    )
    risk = "high" if overdue or (average is not None and average < 5) else "low"
    m.LearningAnalytic.objects.update_or_create(
        student=student,
        class_room=room,
        defaults={
            "avg_score": average or 0,
            "submission_rate": rate,
            "risk_level": risk,
        },
    )
    for link in m.ParentStudentLink.objects.filter(student=student):
        msg = f"{student.full_name} · {room.name} · Đã nộp {rate}%"
        if average is not None:
            msg += f" · Điểm TB {average:.2f}"
        if risk == "high":
            msg += " · Cần hỗ trợ học tập"
        m.AlertNotification.objects.get_or_create(
            recipient=link.parent,
            student=student,
            class_room=room,
            alert_type=risk,
            message=msg,
        )


def field(data, name, limit=150):
    value = data.get(name)
    if not isinstance(value, str) or not value.strip() or len(value.strip()) > limit:
        raise ValidationError(f"Kiểm tra trường {name} (1–{limit} ký tự).")
    return value.strip()


def lookup(qs, data, name):
    return get_object_or_404(qs, pk=UUID(field(data, name)))


def notify_students(room, kind, message, target=None, student=None):
    members = room.enrollments.filter(status="active", student__is_active=True)
    if student is not None:
        members = members.filter(student=student)
    m.AlertNotification.objects.bulk_create([
        m.AlertNotification(recipient_id=pk, student_id=pk, class_room=room,
                            alert_type=kind, message=message, target_id=target)
        for pk in members.values_list("student_id", flat=True)
    ])


@api_view(["GET"])
def notification_status(request):
    remind_student(request.user)
    alerts = scope(request.user, request.user.received_alerts.all())
    return Response({"unread": alerts.filter(is_read=False).count(),
                     "latest": alerts.order_by("-created_at", "-pk").values_list("pk", flat=True).first()})


@api_view(["GET"])
def exam_paper(request, pk):
    from .serializers import QuestionSerializer
    if request.user.role.name.upper() != "STUDENT":
        raise PermissionDenied()
    task = get_object_or_404(scope(request.user, m.Assignment.objects.exclude(exam_kind="")), pk=pk)
    now = timezone.now()
    questions = []
    if task.opens_at <= now < task.due_date and not task.submissions.filter(student=request.user).exists():
        questions = QuestionSerializer(task.questions.order_by("position"), many=True,
                                       context={"request": request}).data
    return Response({"now": now, "questions": questions})


def publish_exam(task, data):
    now = timezone.now()
    start = now
    if data.get("mode") == "schedule":
        start = parse_datetime(field(data, "start"))
        if not start or timezone.is_naive(start) or start <= now:
            raise ValidationError("Chọn thời gian mở đề trong tương lai.")
    elif data.get("mode") != "open":
        raise ValidationError("Chọn cách mở đề.")
    task.opens_at = start
    task.due_date = start + timedelta(minutes=task.duration_minutes)
    task.save(update_fields=["opens_at", "due_date"])
    label = "Bài kiểm tra" if task.exam_kind == "test" else "Bài thi"
    notify_students(task.class_room, "exam",
                    f"{label} · {task.subject} · {task.title}. Mở lúc {timezone.localtime(start):%H:%M ngày %d/%m/%Y}, "
                    f"thời lượng {task.duration_minutes} phút.", task.pk)
    for entry in task.class_room.enrollments.filter(status="active"):
        update_progress(entry.student, task.class_room)
    return task


@api_view(["POST"])
def action(request, operation):
    try:
        with (nullcontext() if operation == "ask" else transaction.atomic()):
            obj = execute(request, operation)
            if operation in ("essay", "quiz", "generate"):
                due = timezone.localtime(obj.due_date).strftime("%H:%M ngày %d/%m/%Y")
                notify_students(obj.class_room, "assignment", f"{obj.subject} · {obj.title}. Hạn nộp {due}.", obj.pk)
            elif operation == "upload":
                notify_students(obj.class_room, "material", f"{obj.subject} · {obj.title}", obj.pk)
            elif operation in ("grade", "feedback"):
                task = obj.assignment
                notify_students(task.class_room, "grade",
                                f"{task.subject} · Giáo viên đã cập nhật điểm hoặc nhận xét cho bài “{task.title}”.",
                                task.pk, obj.student)
            m.AuditLog.objects.create(
                user=request.user,
                action=operation,
                resource_type=obj.__class__.__name__,
                resource_id=obj.pk,
            )
    except Invalid as e:
        raise ValidationError(e.messages)
    except (ValueError, InvalidOperation, IntegrityError, OverflowError):
        raise ValidationError("Dữ liệu không hợp lệ hoặc đã tồn tại.")
    return Response({"id": obj.pk})


def execute(request, op):
    user, data = request.user, request.data
    if not hasattr(data, "get"):
        raise ValidationError("Cần gửi đối tượng JSON.")
    role = user.role.name.upper()
    if op == "read-all" and role == "STUDENT":
        scope(user, user.received_alerts.all()).filter(is_read=False).update(is_read=True)
        return user
    if op == "read":
        alert = lookup(
            scope(user, m.AlertNotification.objects.filter(recipient=user)), data, "id"
        )
        alert.is_read = True
        alert.save()
        return alert
    if role == "ADMIN":
        if op in ("user", "edit-user"):
            account = (
                lookup(m.User.objects.all(), data, "id")
                if op == "edit-user"
                else m.User()
            )
            email = field(data, "email").lower()
            validate_email(email)
            if (
                m.User.objects.filter(email__iexact=email)
                .exclude(pk=account.pk)
                .exists()
            ):
                raise ValidationError("Email đã được sử dụng.")
            account.email = email
            account.full_name = field(data, "name", 120)
            if op == "user" or data.get("role"):
                role_obj = lookup(m.Role.objects.all(), data, "role")
                if op != "user" and account.role_id != role_obj.pk:
                    if account.pk == user.pk or any(
                        rel.exists()
                        for rel in (
                            account.teaching_classes,
                            account.class_enrollments,
                            account.parent_links,
                            account.student_parent_links,
                            account.submissions,
                            account.ai_chat_sessions,
                        )
                    ):
                        raise ValidationError(
                            "Không thể đổi vai trò của chính bạn hoặc tài khoản đã có dữ liệu học tập."
                        )
                account.role = role_obj
            if op == "user" or data.get("password"):
                password = field(data, "password", 128)
                validate_password(password)
                account.password_hash = make_password(password)
            account.save()
            return account
        if op == "toggle":
            account = lookup(m.User.objects.exclude(pk=user.pk), data, "id")
            account.is_active = not account.is_active
            account.save()
            return account
        if op == "link":
            parent = lookup(
                m.User.objects.filter(role__name__iexact="Parent"), data, "parent"
            )
            student = lookup(
                m.User.objects.filter(role__name__iexact="Student"), data, "student"
            )
            return m.ParentStudentLink.objects.create(
                parent=parent, student=student, relationship="parent"
            )
        if op == "unlink":
            link = lookup(m.ParentStudentLink.objects.all(), data, "id")
            m.ParentStudentLink.objects.filter(pk=link.pk).delete()
            return link
    if role == "TEACHER":
        if op == "attendance":
            lesson = lookup(m.TeachingPeriod.objects.select_for_update().filter(teacher=user), data, "id")
            marks = data.get("marks")
            students = {str(pk) for pk in lesson.room.enrollments.filter(status="active")
                        .values_list("student_id", flat=True)}
            if not students or not isinstance(marks, dict) or set(marks) != students:
                raise ValidationError("Kiểm tra lại danh sách học sinh và điểm danh đủ cả lớp.")
            if any(value not in ("present", "late", "excused", "absent") for value in marks.values()):
                raise ValidationError("Trạng thái điểm danh không hợp lệ.")
            notes = data.get("notes", {})
            if not isinstance(notes, dict) or not set(notes) <= students or any(
                not isinstance(note, str) or len(note) > 500 for note in notes.values()
            ):
                raise ValidationError("Kiểm tra học sinh và giới hạn 500 ký tự mỗi ghi chú.")
            for student, note in notes.items():
                if note.strip():
                    lesson.attendance_notes[student] = note.strip()
                else:
                    lesson.attendance_notes.pop(student, None)
            lesson.attendance.update(marks)
            lesson.save(update_fields=["attendance", "attendance_notes"])
            return lesson
        if op in ("period", "cancel-period"):
            room = lookup(user.teaching_classes, data, "room")
            own = m.TeachingPeriod.objects.filter(teacher=user, room=room)
            if op == "cancel-period" or data.get("id"):
                lesson = lookup(own.select_for_update(), data, "id")
                if lesson.attendance:
                    raise ValidationError("Tiết đã có điểm danh. Không thể đổi lịch hoặc hủy tiết.")
            else:
                lesson = m.TeachingPeriod(room=room, teacher=user)
            if op == "cancel-period":
                message = f"Hủy tiết {lesson.period} ngày {lesson.day:%d/%m/%Y} · {lesson.subject}"
                lesson.delete()
            else:
                day = date.fromisoformat(field(data, "day", 10))
                number = int(str(data.get("period")))
                if not 1 <= number <= 12:
                    raise ValidationError("Chọn tiết từ 1 đến 12.")
                m.User.objects.select_for_update().get(pk=user.pk)
                others = m.TeachingPeriod.objects.filter(teacher=user, day=day).exclude(pk=lesson.pk)
                if others.filter(period=number).exists():
                    raise ValidationError("Bạn đã có lịch dạy vào tiết này.")
                start = time.fromisoformat(field(data, "start_time", 5))
                end = time.fromisoformat(field(data, "end_time", 5))
                if start >= end:
                    raise ValidationError("Giờ kết thúc phải sau giờ bắt đầu.")
                if others.filter(start_time__lt=end, end_time__gt=start).exists():
                    raise ValidationError("Khung giờ này trùng với một tiết dạy khác.")
                lesson.start_time, lesson.end_time = start, end
                lesson.day, lesson.period = day, number
                lesson.subject = field(data, "subject", 100)
                lesson.location = str(data.get("location", "")).strip()[:80]
                lesson.save()
                message = f"Lịch học mới: tiết {number} ngày {day:%d/%m/%Y} · {start:%H:%M}–{end:%H:%M} · {lesson.subject}"
                if lesson.location:
                    message += " · " + lesson.location
            notify_students(room, "class_update", message)
            return room
        if op == "announce":
            room = lookup(user.teaching_classes, data, "room")
            if not room.enrollments.filter(status="active",student__is_active=True).exists():
                raise ValidationError("Lớp chưa có học sinh để nhận thông báo.")
            notify_students(room, "announcement", field(data, "message", 1500))
            return room
        if op in ("class", "edit-class"):
            room = (
                lookup(user.teaching_classes, data, "room")
                if op == "edit-class"
                else m.Classroom(teacher=user, join_code=secrets.token_hex(5).upper())
            )
            previous = (room.name, room.grade, room.subject, room.schedule, room.semester_id)
            grade = str(data.get("grade", ""))
            if grade not in {str(n) for n in range(1, 13)}:
                raise ValidationError("Chọn khối lớp từ 1 đến 12.")
            if "term" in data or "start_year" in data:
                year = str(data.get("start_year", ""))
                term = str(data.get("term", ""))
                if not year.isdecimal() or len(year) != 4 or not 1900 <= int(year) <= 9998:
                    raise ValidationError("Năm bắt đầu không hợp lệ.")
                if term not in ("1", "2", "3", "4"):
                    raise ValidationError("Chọn học kỳ I, II, hè hoặc kỳ ngoại khóa.")
                room.semester, _ = m.Semester.objects.get_or_create(start_year=int(year), term=int(term))
            room.grade = int(grade)
            room.name, room.subject = field(data, "name"), field(data, "subject", 100)
            room.schedule = str(data.get("schedule", ""))[:200]
            room.save()
            if op == "edit-class":
                details = []
                if room.name != previous[0]:
                    details.append(f"Đổi tên từ {previous[0]} thành {room.name}")
                if room.grade != previous[1]:
                    details.append(f"Khối {room.grade}")
                if room.subject != previous[2]:
                    details.append(f"Môn học: {room.subject}")
                if room.schedule != previous[3]:
                    details.append("Lịch học: " + (room.schedule or "Chưa xếp lịch"))
                if room.semester_id != previous[4]:
                    details.append(str(room.semester))
                if details:
                    notify_students(room, "class_update", " · ".join(details))
            return room
        if op == "delete-class":
            room = lookup(user.teaching_classes.select_for_update(), data, "room")
            if (
                room.enrollments.exists()
                or room.periods.exists()
                or room.assignments.exists()
                or room.learning_materials.exists()
                or room.ai_chat_sessions.exists()
                or room.class_messages.exists()
            ):
                raise ValidationError(
                    "Chỉ xóa được lớp trống để bảo toàn lịch sử học tập."
                )
            user.teaching_classes.filter(pk=room.pk).delete()
            return room
        if op == "feedback":
            item = lookup(
                m.Submission.objects.filter(assignment__class_room__teacher=user),
                data,
                "id",
            )
            item.ai_feedback = learning.feedback(item)
            item.save(update_fields=["ai_feedback"])
            return item
        if op in ("remove", "restore"):
            entry = lookup(
                m.ClassEnrollment.objects.filter(class_room__teacher=user), data, "id"
            )
            restored = op == "restore" and entry.status != "active"
            entry.status = "inactive" if op == "remove" else "active"
            entry.save()
            if restored:
                notify_students(entry.class_room, "class_update", "Giáo viên đã khôi phục quyền tham gia lớp của bạn.", student=entry.student)
            return entry
        if op == "grade":
            item = lookup(
                m.Submission.objects.filter(assignment__class_room__teacher=user),
                data,
                "id",
            )
            score = Decimal(field(data, "score", 6))
            if not score.is_finite() or not 0 <= score <= item.assignment.max_score:
                raise ValidationError("Điểm ngoài thang điểm.")
            item.score, item.ai_feedback, item.status = (
                score,
                field(data, "feedback", 2000),
                "graded",
            )
            item.save()
            update_progress(item.student, item.assignment.class_room)
            return item
        if op == "publish-exam":
            draft = lookup(m.Assignment.objects.select_for_update().filter(
                class_room__teacher=user, opens_at=None).exclude(exam_kind=""), data, "id")
            return publish_exam(draft, data)
        if op in ("essay", "quiz", "generate", "upload", "exam"):
            room = lookup(user.teaching_classes, data, "room")
            title = field(data, "title", 200)
            subject = field(data, "subject", 100) if data.get("subject") else room.subject
            if op == "upload":
                return learning.upload(request.FILES.get("file"), user, room, title, subject)
            if op == "exam":
                kind, form = data.get("kind"), data.get("format")
                minutes = int(str(data.get("minutes")))
                if kind not in ("test", "exam") or form not in ("quiz", "essay") or not 1 <= minutes <= 300:
                    raise ValidationError("Kiểm tra loại đề, hình thức và thời lượng từ 1 đến 300 phút.")
                if data.get("id"):
                    task = lookup(room.assignments.select_for_update().filter(opens_at=None).exclude(exam_kind=""), data, "id")
                    task.questions.all().delete()
                else:
                    task = m.Assignment(class_room=room, created_by=user)
                task.exam_kind, task.duration_minutes = kind, minutes
            else:
                form = "essay" if op == "essay" else "quiz"
                due = parse_datetime(field(data, "due"))
                if not due or timezone.is_naive(due) or due <= timezone.now():
                    raise ValidationError("Hạn nộp phải ở tương lai.")
                task = m.Assignment(class_room=room, created_by=user, due_date=due, is_ai_generated=op=="generate")
            task.subject, task.title, task.type = subject, title, form
            task.save()
            if form == "essay":
                task.questions.create(content=field(data, "prompt", 10000), question_type="essay", points=10)
            else:
                add_quiz_questions(task, learning.generate(room, title, subject) if op=="generate" else data.get("questions"))
            if op == "exam":
                return task if data.get("mode") == "draft" else publish_exam(task, data)
            for entry in room.enrollments.filter(status="active"):
                update_progress(entry.student, room)
            return task
    if role == "STUDENT":
        if op == "join":
            room = get_object_or_404(
                m.Classroom, join_code=field(data, "code", 12).upper()
            )
            entry, created = room.enrollments.get_or_create(student=user)
            if not created:
                raise ValidationError("Bạn đã tham gia hoặc đã bị xóa khỏi lớp.")
            update_progress(user, room)
            return entry
        if op == "ask":
            room = lookup(scope(user, m.Classroom.objects.all()), data, "room")
            return learning.ask(user, room, field(data, "message", 1500))
        if op == "submit":
            quiz = lookup(
                scope(user, m.Assignment.objects.select_for_update()), data, "id"
            )
            if quiz.exam_kind and (not quiz.opens_at or timezone.now() < quiz.opens_at):
                raise ValidationError("Chưa đến giờ làm bài.")
            if quiz.submissions.filter(student=user).exists() or (
                quiz.due_date and quiz.due_date <= timezone.now()
            ):
                raise ValidationError("Bài đã nộp hoặc quá hạn.")
            if quiz.type == "essay":
                return save_submission(quiz, user, request)
            questions, answers = list(quiz.questions.all()), data.get("answers")
            if isinstance(answers, str):
                answers = json.loads(answers)
            if (
                not questions
                or not isinstance(answers, dict)
                or set(answers) != {str(q.pk) for q in questions}
            ):
                raise ValidationError("Hãy trả lời tất cả câu hỏi.")
            correct = 0
            for q in questions:
                choice = answers[str(q.pk)]
                if not isinstance(choice, str) or choice not in (q.options_json or {}):
                    raise ValidationError("Lựa chọn không hợp lệ.")
                correct += choice == q.correct_answer
            return save_submission(
                quiz, user, request, answers=answers,
                score=round(quiz.max_score * correct / len(questions), 2),
                feedback=f"Đúng {correct}/{len(questions)} câu.",
            )
    raise PermissionDenied()


def add_quiz_questions(quiz, questions):
    if not isinstance(questions, list) or not 1 <= len(questions) <= 50:
        raise ValidationError("Đề cần từ 1 đến 50 câu.")
    for position, q in enumerate(questions):
        if not isinstance(q, dict) or q.get("answer") not in list("ABCD"):
            raise ValidationError("Thiếu đáp án đúng.")
        options = {k: field(q, k, 500) for k in "ABCD"}
        if len(set(options.values())) < 4:
            raise ValidationError("Các lựa chọn phải khác nhau.")
        quiz.questions.create(
            position=position,
            content=field(q, "content", 2000),
            options_json=options,
            correct_answer=q["answer"],
            points=round(10 / len(questions), 2),
            question_type="multiple_choice",
        )
