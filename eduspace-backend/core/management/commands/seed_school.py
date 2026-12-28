from datetime import timedelta
from django.conf import settings
from django.contrib.auth.hashers import make_password
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone
from core.models import Classroom, User, Role
from core.sample_lessons import MATH, VIET, ENGLISH, IT
from core.workflow import update_progress


def lesson(room, subject, content):
    title, concept, example, prompt = content
    task, created = room.assignments.get_or_create(
        subject=subject, title=title, type="essay",
        defaults=dict(created_by=room.teacher, due_date=timezone.now()+timedelta(days=30)),
    )
    if created:
        task.questions.create(content=prompt, question_type="essay", points=10)
    text = (
        f"EDUSPACE | {room.name} | {subject} | Khối {room.grade}\n\n{title.upper()}\n\n"
        f"1. Ghi nhớ\n{concept}\n\n2. Ví dụ\n{example}\n\n"
        f"3. Tự luyện\n{prompt}\n\n"
        "Tự kiểm tra: Em đã trả lời đủ các ý chưa? Đọc lại bài trước khi nộp.\n"
    )
    material, added = room.learning_materials.get_or_create(
        subject=subject, title="Phiếu học tập – "+title, file_type="txt",
        defaults=dict(uploaded_by=room.teacher, embedding_status="lexical"),
    )
    path = f"materials/{material.pk}.txt"
    if added or not default_storage.exists(path):
        if not default_storage.exists(path):
            default_storage.save(path, ContentFile(text.encode("utf-8-sig")))
        material.file_url = f"/api/download/{material.pk}/"
        material.save(update_fields=["file_url"])
        material.chunks.get_or_create(chunk_index=0, defaults=dict(
            content_text=text, token_count=len(text.split())))
    return created


class Command(BaseCommand):
    help = "Tạo dữ liệu minh họa 12 khối sau seed_eduspace"

    @transaction.atomic
    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError("Chỉ dùng cho môi trường demo.")
        teacher = User.objects.get(email="gv.minh@eduspace.edu.vn", role__name="Teacher")
        student, _ = User.objects.get_or_create(email="hs.demo@eduspace.edu.vn", defaults=dict(
            role=Role.objects.get(name="Student"), full_name="Học sinh trải nghiệm",
            password_hash=make_password("EduSpace@2026")))
        if student.role.name != "Student":
            raise CommandError("Tài khoản trải nghiệm không phải học sinh.")
        count = 0
        for grade in range(1,13):
            room, _ = Classroom.objects.get_or_create(join_code=f"MAU{grade:02}A", defaults=dict(
                name=f"Lớp {grade}A · Mẫu", teacher=teacher, grade=grade, subject="Toán",
                description="Lớp trải nghiệm EduSpace"))
            if room.teacher_id != teacher.pk or room.grade != grade or room.description != "Lớp trải nghiệm EduSpace":
                raise CommandError(f"Mã lớp đã được sử dụng: {room.join_code}")
            room.enrollments.get_or_create(student=student)
            for subject, lessons in [("Toán",MATH), ("Tiếng Việt" if grade<=5 else "Ngữ văn",VIET), ("Tiếng Anh",ENGLISH)]:
                count += lesson(room,subject,lessons[grade-1])
            update_progress(student, room)
        for room in teacher.teaching_classes.filter(join_code="EDU10A1",grade=10,subject="Tin học / AI Cơ bản") | teacher.teaching_classes.filter(name="25410192",grade=8,subject="Toán"):
            if lesson(room,room.subject,IT if room.grade==10 else MATH[7]):
                count += 1
                for entry in room.enrollments.filter(status="active"):
                    update_progress(entry.student,room)
        self.stdout.write(f"12 lớp mẫu · {count} đề mới")
