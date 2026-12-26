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


@api_view(["GET"])
def summary(request):
    from .urls import router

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
    data["ai_enabled"] = learning.enabled()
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


def update_progress(student, room):
    work = m.Submission.objects.filter(student=student, assignment__class_room=room)
    average = work.aggregate(a=Avg("score"))["a"]
    total = room.assignments.count()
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


@api_view(["POST"])
def action(request, operation):
    try:
        with transaction.atomic():
            obj = execute(request, operation)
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
        if op in ("class", "edit-class"):
            room = (
                lookup(user.teaching_classes, data, "room")
                if op == "edit-class"
                else m.Classroom(teacher=user, join_code=secrets.token_hex(5).upper())
            )
            room.name, room.subject = field(data, "name"), field(data, "subject", 100)
            room.schedule = str(data.get("schedule", ""))[:200]
            room.save()
            return room
        if op == "delete-class":
            room = lookup(user.teaching_classes.select_for_update(), data, "room")
            if (
                room.enrollments.exists()
                or room.assignments.exists()
                or room.learning_materials.exists()
                or room.ai_chat_sessions.exists()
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
            entry.status = "inactive" if op == "remove" else "active"
            entry.save()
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
        if op in ("quiz", "generate", "upload"):
            room = lookup(user.teaching_classes, data, "room")
            title = field(data, "title", 200)
            if op == "upload":
                return learning.upload(request.FILES.get("file"), user, room, title)
            due = parse_datetime(field(data, "due"))
            if not due or timezone.is_naive(due) or due <= timezone.now():
                raise ValidationError("Hạn nộp phải ở tương lai.")
            questions = (
                learning.generate(room, title)
                if op == "generate"
                else data.get("questions")
            )
            if not isinstance(questions, list) or not 1 <= len(questions) <= 50:
                raise ValidationError("Đề cần từ 1 đến 50 câu.")
            quiz = room.assignments.create(
                title=title,
                created_by=user,
                type="quiz",
                due_date=due,
                is_ai_generated=op == "generate",
            )
            for q in questions:
                if not isinstance(q, dict) or q.get("answer") not in list("ABCD"):
                    raise ValidationError("Thiếu đáp án đúng.")
                options = {k: field(q, k, 500) for k in "ABCD"}
                if len(set(options.values())) < 4:
                    raise ValidationError("Các lựa chọn phải khác nhau.")
                quiz.questions.create(
                    content=field(q, "content", 2000),
                    options_json=options,
                    correct_answer=q["answer"],
                    points=round(10 / len(questions), 2),
                    question_type="multiple_choice",
                )
            for entry in room.enrollments.filter(status="active"):
                update_progress(entry.student, room)
            return quiz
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
            if quiz.submissions.filter(student=user).exists() or (
                quiz.due_date and quiz.due_date <= timezone.now()
            ):
                raise ValidationError("Bài đã nộp hoặc quá hạn.")
            questions, answers = list(quiz.questions.all()), data.get("answers")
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
            item = quiz.submissions.create(
                student=user,
                answers_json=answers,
                status="graded",
                score=round(quiz.max_score * correct / len(questions), 2),
                ai_feedback=f"Đúng {correct}/{len(questions)} câu.",
            )
            update_progress(user, quiz.class_room)
            return item
    raise PermissionDenied()
