import uuid
from django.conf import settings
from django.core.management.base import CommandError
from decimal import Decimal
from django.contrib.auth.hashers import make_password
from django.core.management.base import BaseCommand
from django.utils import timezone

from core.models import (
    AIChatMessage,
    AIChatSession,
    AlertNotification,
    Assignment,
    AuditLog,
    ClassEnrollment,
    Classroom,
    DocumentChunk,
    LearningAnalytic,
    LearningMaterial,
    ParentStudentLink,
    Question,
    Role,
    School,
    Submission,
    User,
)


class Command(BaseCommand):
    help = "Nạp dữ liệu mẫu ban đầu cho hệ thống EduSpace"

    def handle(self, *args, **options):
        if not settings.DEBUG:
            raise CommandError("Demo only")
        roles_data = [
            ("Admin", "Quản trị viên hệ thống EduSpace"),
            ("Teacher", "Giáo viên quản lý lớp học, học liệu và bài tập"),
            ("Student", "Học sinh tham gia lớp học và luyện tập với AI Tutor"),
            ("Parent", "Phụ huynh theo dõi tiến độ và cảnh báo học tập"),
            ("Training", "Phòng đào tạo quản lý học sinh, lớp học và lịch dạy"),
            ("Admissions", "Phòng tuyển sinh tiếp nhận và xét duyệt hồ sơ"),
        ]
        roles = {}
        for name, desc in roles_data:
            role, _ = Role.objects.get_or_create(name=name, defaults={"description": desc})
            roles[name] = role
        school, _ = School.objects.get_or_create(name="Trường EduSpace")

        default_pw = make_password("EduSpace@2026")
        users_data = [
            ("admin@edu.space.vn", "Quản trị viên EduSpace", "Admin"),
            ("gv.minh@eduspace.edu.vn", "Thầy Trần Minh", "Teacher"),
            ("hs.an@eduspace.edu.vn", "Em Nguyễn Văn An", "Student"),
            ("hs.binh@eduspace.edu.vn", "Em Lê Thị Bình", "Student"),
            ("ph.an@eduspace.edu.vn", "Phụ huynh Nguyễn Văn Hùng", "Parent"),
            ("hs.lan@eduspace.edu.vn", "Em Nguyễn Thùy Lan", "Student"),
            ("hs.nam@eduspace.edu.vn", "Em Trần Hoàng Nam", "Student"),
            ("hs.ha@eduspace.edu.vn", "Em Lê Minh Hà", "Student"),
            ("hs.khanh@eduspace.edu.vn", "Em Phạm Gia Khánh", "Student"),
            ("hs.vy@eduspace.edu.vn", "Em Nguyễn Khánh Vy", "Student"),
            ("hs.long@eduspace.edu.vn", "Em Đỗ Thành Long", "Student"),
            ("hs.trang@eduspace.edu.vn", "Em Vũ Ngọc Trang", "Student"),
            ("hs.phuc@eduspace.edu.vn", "Em Bùi Minh Phúc", "Student"),
            ("hs.quynh@eduspace.edu.vn", "Em Hoàng Anh Quỳnh", "Student"),
            ("hs.tuan@eduspace.edu.vn", "Em Nguyễn Quốc Tuấn", "Student"),
            ("hs.thao@eduspace.edu.vn", "Em Trần Phương Thảo", "Student"),
            ("hs.duc@eduspace.edu.vn", "Em Phạm Minh Đức", "Student"),
            ("pdt@eduspace.edu.vn", "Phòng đào tạo EduSpace", "Training"),
            ("tuyensinh@eduspace.edu.vn", "Tuyển sinh EduSpace", "Admissions"),
        ]
        users = {}
        prefixes = {"Student": "EPS", "Teacher": "EPT", "Admin": "EPA", "Parent": "EPP", "Training": "EPD", "Admissions": "EPN"}
        for email, full_name, role_name in users_data:
            prefix = prefixes.get(role_name, "EPU")
            used = set(User.objects.filter(education_code__startswith=prefix).values_list("education_code", flat=True))
            number = 1
            while f"{prefix}{number:05d}" in used:
                number += 1
            user, _ = User.objects.get_or_create(
                email=email,
                defaults={
                    "role": roles[role_name],
                    "grade": None,
                    "full_name": full_name,
                    "password_hash": default_pw,
                    "is_active": True,
                    "school": school,
                    "education_code": f"{prefix}{number:05d}",
                },
            )
            users[email] = user

        ParentStudentLink.objects.get_or_create(
            parent=users["ph.an@eduspace.edu.vn"],
            student=users["hs.an@eduspace.edu.vn"],
            defaults={"relationship": "father"},
        )

        classroom, _ = Classroom.objects.get_or_create(
            join_code="EDU10A1",
            defaults={
                "teacher": users["gv.minh@eduspace.edu.vn"],
                "name": "Tin học & STEM 10A1",
                "grade": 10,
                "subject": "Tin học / AI Cơ bản",
                "description": "Lớp học thử nghiệm hệ sinh thái lớp học thông minh EduSpace",
            },
        )

        for student_email in ["hs.an@eduspace.edu.vn", "hs.binh@eduspace.edu.vn"]:
            ClassEnrollment.objects.get_or_create(
                class_room=classroom,
                student=users[student_email],
                defaults={"status": "active"},
            )

        material, _ = LearningMaterial.objects.get_or_create(
            class_room=classroom,
            title="Chuyên đề 1: Tư duy thuật toán và giải quyết vấn đề",
            defaults={
                "subject": classroom.subject,
                "uploaded_by": users["gv.minh@eduspace.edu.vn"],
                "file_url": "https://example.com/materials/chuyen-de-1.pdf",
                "file_type": "pdf",
                "embedding_status": "completed",
            },
        )
        DocumentChunk.objects.get_or_create(
            material=material,
            chunk_index=0,
            defaults={
                "content_text": "Thuật toán là dãy các thao tác hữu hạn, rõ ràng để giải quyết một bài toán từ input đến output.",
                "vector_id": f"vec-{uuid.uuid4().hex[:12]}",
                "token_count": 42,
            },
        )

        assignment, _ = Assignment.objects.get_or_create(
            class_room=classroom,
            title="Bài tập thực hành 01: Biến, điều kiện và vòng lặp",
            defaults={
                "subject": classroom.subject,
                "created_by": users["gv.minh@eduspace.edu.vn"],
                "type": "quiz_practice",
                "is_ai_generated": True,
                "due_date": timezone.now() + timezone.timedelta(days=7),
                "max_score": Decimal("10.00"),
            },
        )
        question, _ = Question.objects.get_or_create(
            assignment=assignment,
            content="Cấu trúc nào dùng để lặp khi biết trước số lần lặp?",
            defaults={
                "question_type": "multiple_choice",
                "options_json": {"A": "if-else", "B": "for", "C": "switch", "D": "return"},
                "correct_answer": "B",
                "points": Decimal("5.00"),
            },
        )
        Submission.objects.get_or_create(
            assignment=assignment,
            student=users["hs.an@eduspace.edu.vn"],
            defaults={
                "answers_json": {str(question.pk): "B"},
                "score": Decimal("8.50"),
                "ai_feedback": "Làm tốt phần nhận diện vòng lặp; cần giải thích rõ hơn điều kiện dừng.",
                "status": "graded",
            },
        )

        session, _ = AIChatSession.objects.get_or_create(
            student=users["hs.an@eduspace.edu.vn"],
            class_room=classroom,
            title="Hỏi đáp thuật toán tìm kiếm nhị phân",
        )
        AIChatMessage.objects.get_or_create(
            session=session,
            sender_role="assistant",
            content="Trước khi viết code tìm kiếm nhị phân, theo em điều kiện tiên quyết của mảng đầu vào là gì?",
            defaults={
                "cited_chunks_json": [{"chunk_index": 0, "score": 0.91}],
                "socratic_hint_level": 1,
            },
        )

        LearningAnalytic.objects.get_or_create(
            student=users["hs.an@eduspace.edu.vn"],
            class_room=classroom,
            defaults={
                "avg_score": Decimal("8.50"),
                "submission_rate": Decimal("100.00"),
                "risk_level": "low",
            },
        )
        AlertNotification.objects.get_or_create(
            recipient=users["ph.an@eduspace.edu.vn"],
            student=users["hs.an@eduspace.edu.vn"],
            class_room=classroom,
            alert_type="progress_update",
            defaults={
                "message": "Em Nguyễn Văn An đã hoàn thành bài tập 01 với điểm 8.50.",
                "is_read": False,
            },
        )

        AuditLog.objects.get_or_create(
            user=users["admin@edu.space.vn"],
            action="SEED_INITIAL_DATA",
            resource_type="classroom",
            resource_id=classroom.id,
        )

        self.stdout.write(self.style.SUCCESS("Đã nạp dữ liệu mẫu EduSpace thành công!"))
