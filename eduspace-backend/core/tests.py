from django.test import TestCase, override_settings
from django.core.management import call_command
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient
from tempfile import TemporaryDirectory
from unittest.mock import patch
from .models import Classroom, Role, User, School
from io import StringIO


@override_settings(
    DEBUG=True, PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"]
)
class WorkflowTest(TestCase):
    def setUp(self):
        # Keep login throttle counters isolated between test cases.
        self.enable_cache = override_settings(CACHES={"default": {
            "BACKEND": "django.core.cache.backends.locmem.LocMemCache", "LOCATION": self.id()
        }})
        self.enable_cache.enable()
        self.addCleanup(self.enable_cache.disable)
        call_command("seed_eduspace", stdout=StringIO())
        self.client = APIClient(enforce_csrf_checks=True)

    def login(self, name):
        csrf = self.client.get("/api/me/").data["csrf"]
        response = self.client.post(
            "/api/login/",
            {"email": name + "@eduspace.edu.vn", "password": "EduSpace@2026"},
            format="json",
            HTTP_X_CSRFTOKEN=csrf,
        )
        self.assertEqual(response.status_code, 200, response.data)
        self.client.credentials(HTTP_X_CSRFTOKEN=response.data["csrf"])

    def action(self, op, status=200, **data):
        response = self.client.post(
            "/api/action/" + op + "/",
            data,
            format="multipart" if "file" in data else "json",
        )
        self.assertEqual(response.status_code, status, response.data)
        return response.data.get("id") if status == 200 else None

    def office(self, op, status=200, **data):
        teacher = User.objects.get(email="gv.minh@eduspace.edu.vn")
        officer, _ = User.objects.get_or_create(email="training@example.org", defaults={
            "role": Role.objects.get(name="Training"), "school": teacher.school})
        if op == "class":
            data.setdefault("teacher", str(teacher.pk))
        client = APIClient()
        client.force_authenticate(user=officer)
        response = client.post("/api/action/" + op + "/", data, format="json")
        self.assertEqual(response.status_code, status, response.data)
        return response.data.get("id") if status == 200 else None

    def test_office_login_and_school_boundary(self):
        self.login("admin")
        other = self.action("school", name="Trường B")
        roles = {r["name"]: r["id"] for r in self.summary()["roles"]}
        for role in ("Admissions", "Training"):
            self.action("user", role=roles[role], school=other, name=role,
                        email=role.lower()+"@eduspace.edu.vn", password="EduSpace@2026")
        self.login("admissions")
        self.assertEqual(self.summary()["users"], [])
        pk = self.action("application", name="Student B", email="student.b@example.org", grade=10, phone="0900000000")
        self.action("forward", id=pk)
        self.login("training")
        self.assertEqual(self.summary()["classes"], [])
        self.assertEqual(len(self.summary()["applications"]), 1)
        room = Classroom.objects.first()
        self.action("class", 404, teacher=room.teacher_id, grade=10, name="10B", subject="Math")
        self.action("period", 404, room=room.pk)
        self.action("admit", id=pk, password="EduSpace@2026")
        self.login("gv.minh")
        self.action("enroll", 400, room=room.pk, email="student.b@example.org", reason="new")

    def test_school_permissions(self):
        self.login("gv.minh")
        room = Classroom.objects.first()
        for op in ("class", "edit-class", "delete-class", "period", "cancel-period", "remove", "restore"):
            self.action(op, 403, room=room.pk)
        admissions = User.objects.create(email="intake@example.org", role=Role.objects.get(name="Admissions"))
        client = APIClient()
        client.force_authenticate(user=admissions)
        email = "newstudent@example.org"
        record = client.post("/api/action/application/", dict(name="New", email=email, phone="0901234567", grade=10), format="json").data["id"]
        self.office("admit", 404, id=record)
        self.assertEqual(client.post("/api/action/forward/", {"id":record}, format="json").status_code, 200)
        self.assertEqual(client.post("/api/action/admit/", {"id":record}, format="json").status_code, 403)
        self.office("admit", id=record, password="Sample-user-8729")
        self.office("admit", 404, id=record)
        wrong = self.office("class", name="7A", grade=7, subject="Math")
        self.action("enroll", 400, room=wrong, email=email, reason="late")
        self.action("enroll", 400, room=room.pk, email=email)
        self.action("enroll", room=room.pk, email=email, reason="new")
        self.action("enroll", 400, room=room.pk, email=email, reason="late")
        other = School.objects.create(name="Other")
        admissions.school = other
        admissions.save()
        self.assertEqual(client.get("/api/summary/").json()["applications"], [])
        self.login("hs.an")
        self.action("join", 403, code=room.join_code)

    def summary(self):
        return self.client.get("/api/summary/").json()

    def test_session(self):
        self.assertEqual(self.client.get("/users/").status_code, 403)
        self.assertEqual(self.client.post("/api/login/", {}).status_code, 403)
        self.login("admin")
        self.assertEqual(len(self.summary()["users"]), 5)
        self.client.post("/api/logout/")
        self.assertEqual(self.client.get("/api/summary/").status_code, 403)

    def test_quiz(self):
        self.login("gv.minh")
        room = self.office("class", grade=10, name="Test", subject="Tin")
        quiz = self.action(
            "quiz",
            room=room,
            title="Quiz",
            due="2099-01-01T00:00:00Z",
            questions=[dict(content="2+2", A="4", B="5", C="6", D="7", answer="A")],
        )
        self.login("hs.an")
        self.assertNotIn(str(quiz), str(self.summary()))
        self.office("enroll", room=room, email="hs.an@eduspace.edu.vn")
        q = next(q for q in self.summary()["questions"] if q["assignment"] == str(quiz))
        self.assertNotIn("correct_answer", q)
        answers = {q["id"]: "B"}
        item = self.action("submit", id=quiz, answers=answers, score=10)
        self.action("submit", 400, id=quiz, answers=answers)
        self.action("grade", 403, id=item, score="10", feedback="x")
        self.login("ph.an")
        self.assertTrue(
            any(
                a["alert_type"] == "high"
                for a in self.summary()["alerts-notifications"]
            )
        )
        self.login("hs.binh")
        self.assertNotIn(str(item), str(self.summary()))

    @patch("core.learning.enabled", return_value=False)
    def test_material(self, _):
        with TemporaryDirectory() as temp, override_settings(MEDIA_ROOT=temp):
            self.login("gv.minh")
            room = Classroom.objects.first().pk
            material = self.action(
                "upload",
                room=room,
                title="Test",
                file=SimpleUploadedFile("a.txt", b"Python tutorial"),
            )
            self.login("hs.an")
            self.action("ask", room=room, message="Python")
            self.assertIn("Python tutorial", str(self.summary()["ai-chat-messages"]))
            response = self.client.get(f"/api/download/{material}/")
            self.assertEqual(b"".join(response.streaming_content), b"Python tutorial")
            response.close()

    @override_settings(EMAIL_BACKEND="django.core.mail.backends.locmem.EmailBackend")
    def test_reset(self):
        from django.core import mail

        self.login("hs.an")
        self.client.post("/api/reset/", {"email": "hs.an@eduspace.edu.vn"})
        token = mail.outbox[0].body.split("token=")[1]
        body = {"password": "Test-Reset-999", "token": token}
        self.assertEqual(self.client.post("/api/reset/", body).status_code, 200)
        self.assertEqual(self.client.get("/api/summary/").status_code, 403)
        self.assertEqual(self.client.post("/api/reset/", body).status_code, 400)

    def test_family(self):
        self.login("admin")
        row = self.summary()["parent-student-links"][0]
        self.action("unlink", id=row["id"])
        self.login("ph.an")
        for key in (
            "alerts-notifications",
            "submissions",
            "classes",
            "learning-analytics",
        ):
            self.assertEqual(self.summary()[key], [])

    def test_account(self):
        self.login("admin")
        role = next(r["id"] for r in self.summary()["roles"] if r["name"] == "Teacher")
        pk = self.action(
            "user",
            name="New",
            email="new@eduspace.edu.vn",
            role=role,
            password="EduSpace@2026",
        )
        self.login("new")
        self.assertEqual(self.summary()["classes"], [])
        self.action(
            "edit-class",
            403,
            room=Classroom.objects.first().pk,
            name="Other",
            subject="Math",
        )
        self.login("admin")
        self.action("toggle", id=pk)
        self.assertFalse(
            next(u for u in self.summary()["users"] if u["id"] == str(pk))["is_active"]
        )

    @patch("core.learning.enabled", return_value=True)
    @patch("core.learning.complete")
    def test_ai(self, complete, _):
        from .models import Assignment

        self.login("gv.minh")
        room = Classroom.objects.first().pk
        complete.return_value = "bad JSON"
        self.action("generate", 400, room=room, title="AI", due="2099-01-01T00:00:00Z")
        self.assertEqual(Assignment.objects.count(), 1)
        complete.return_value = (
            '[{"content":"2+2","A":"4","B":"6","C":"8","D":"10","answer":"A"}]'
        )
        quiz = self.action(
            "generate", room=room, title="AI", due="2099-01-01T00:00:00Z"
        )
        self.login("hs.an")
        complete.return_value = "Goi y [1]"
        self.action("ask", room=room, message="test")
        self.assertIn("Goi y [1]", str(self.summary()["ai-chat-messages"]))
        q = Assignment.objects.get(pk=quiz).questions.get()
        item = self.action("submit", id=quiz, answers={str(q.pk): "A"})
        self.login("gv.minh")
        complete.return_value = "Tot"
        self.action("feedback", id=item)
        self.assertEqual(q.assignment.submissions.get().ai_feedback, "Tot")

    def test_overdue(self):
        from .models import Assignment, LearningAnalytic
        from django.utils import timezone

        Assignment.objects.update(due_date=timezone.now())
        call_command("refresh_progress")
        self.assertTrue(
            LearningAnalytic.objects.filter(
                student__email__startswith="hs.binh", risk_level="high"
            ).exists()
        )

    @patch.dict(
        "os.environ",
        {"AI_EMBED_URL": "https://example.invalid/embed", "AI_EMBED_MODEL": "test"},
    )
    @patch("core.learning.urlopen")
    def test_embedding(self, http):
        from .learning import embed
        from io import BytesIO

        http.return_value = BytesIO(b'{"data":[{"index":0,"embedding":[3,4]}]}')
        self.assertEqual(embed(["example"]), [[0.6, 0.8]])

    def test_class_lifecycle(self):
        self.login("gv.minh")
        self.office("delete-class", 400, room=Classroom.objects.first().pk)
        pk = self.office("class", grade=10, name="Test", subject="Math", schedule="Monday")
        self.assertEqual(Classroom.objects.get(pk=pk).schedule, "Monday")
        self.office("delete-class", room=pk)
        self.assertFalse(Classroom.objects.filter(pk=pk).exists())

    def test_school_levels(self):
        self.login("gv.minh")
        for grade in [0, 13, None, "abc"]:
            self.office("class", 400, name="Test", subject="Toán", grade=grade)
        for grade, level in [(1,"Tiểu học"), (5,"Tiểu học"), (6,"THCS"), (9,"THCS"), (10,"THPT"), (12,"THPT")]:
            pk = self.office("class", grade=grade, name="Test", subject="Toán")
            row = next(c for c in self.summary()["classes"] if c["id"] == str(pk))
            self.assertEqual((row["grade"],row["school_level"]),(grade,level))
        self.office("edit-class",room=pk,grade="7",name="7A",subject="Toán")
        self.assertEqual(Classroom.objects.get(pk=pk).school_level,"THCS")

    @patch("core.learning.enabled", return_value=True)
    @patch("core.learning.complete", return_value="Chào An!")
    def test_conversation(self, complete, _):
        self.login("gv.minh")
        room = self.office("class", grade=10, name="Test", subject="Toán")
        self.login("hs.an")
        self.office("enroll", room=room, email="hs.an@eduspace.edu.vn")
        self.action("ask",room=room,message="Mình là An.")
        self.action("ask",room=room,message="Mình tên gì?")
        self.assertEqual(complete.call_args.kwargs["history"],[
            {"role":"user","content":"Mình là An."},
            {"role":"assistant","content":"Chào An!"}
        ])
        self.login("hs.binh")
        self.office("enroll", room=room, email="hs.binh@eduspace.edu.vn")
        self.action("ask",room=room,message="Xin chào")
        self.assertEqual(complete.call_args.kwargs["history"],[])

    def test_docx_preview(self):
        from io import BytesIO
        from zipfile import ZipFile
        with TemporaryDirectory() as temp, override_settings(MEDIA_ROOT=temp):
            self.login("gv.minh")
            task = self.action("essay", room=Classroom.objects.first().pk, title="Bài viết",
                               prompt="Tả sân trường", due="2099-01-01T00:00:00Z")
            stream = BytesIO()
            with ZipFile(stream, "w") as archive:
                archive.writestr("word/document.xml", '<w:document xmlns:w="word"><w:p><w:r><w:t>Tiếng Việt</w:t></w:r></w:p></w:document>')
            self.login("hs.an")
            pk = self.action("submit", id=task, file=SimpleUploadedFile("bai.docx", stream.getvalue()))
            url = f"/api/submission-file/{pk}/?preview=docx"
            self.login("hs.binh")
            self.assertEqual(self.client.get(url).status_code, 404)
            self.login("gv.minh")
            self.assertEqual(self.client.get(url).json()["text"], "Tiếng Việt")

    def test_written_assignment(self):
        with TemporaryDirectory() as temp, override_settings(MEDIA_ROOT=temp):
            self.login("gv.minh")
            room = Classroom.objects.first().pk
            args = dict(room=room, title="Viết đoạn văn", due="2099-01-01T00:00:00Z")
            self.action("essay",400,**args)
            task = self.action("essay",prompt="Tả sân trường",**args)
            self.login("hs.an")
            self.action("submit",400,id=task,text="  ")
            self.action("submit",400,id=task,file=SimpleUploadedFile("bad.exe",b"data"))
            pk = self.action("submit",id=task,file=SimpleUploadedFile("bai.txt",b"answer"),score="10")
            self.action("submit",400,id=task,text="again")
            row = next(s for s in self.summary()["submissions"] if s["id"]==str(pk))
            self.assertIsNone(row["score"])
            self.assertEqual(row["status"],"submitted")
            self.login("hs.binh")
            self.assertEqual(self.client.get(row["content_url"]).status_code,404)
            self.action("submit",id=task,text="Bài của Bình")
            self.login("gv.minh")
            response = self.client.get(row["content_url"])
            self.assertEqual(b"".join(response.streaming_content),b"answer")
            response.close()
            self.action("grade",id=pk,score="9",feedback="Tốt")
            self.login("hs.an")
            graded = next(s for s in self.summary()["submissions"] if s["id"]==str(pk))
            self.assertEqual(graded["score"],"9.00")
            self.assertEqual(graded["ai_feedback"],"Tốt")

    def test_quiz_with_attachment(self):
        import json
        from .models import Assignment, Submission
        with TemporaryDirectory() as temp, override_settings(MEDIA_ROOT=temp):
            self.login("hs.binh")
            task = Assignment.objects.first()
            answers = {str(q.pk):q.correct_answer for q in task.questions.all()}
            pk = self.action("submit", id=task.pk, answers=json.dumps(answers),
                             text="Giải thích",file=SimpleUploadedFile("work.txt",b"solution"))
            item = Submission.objects.get(pk=pk)
            self.assertEqual(item.score,10)
            self.assertEqual(item.answers_json["text"],"Giải thích")
            self.login("gv.minh")
            response=self.client.get(item.content_url)
            self.assertEqual(b"".join(response.streaming_content),b"solution")
            response.close()

    def test_school_content(self):
        with TemporaryDirectory() as temp, override_settings(MEDIA_ROOT=temp):
            for _ in range(2):
                call_command("seed_school",stdout=StringIO())
            self.login("hs.demo")
            data=self.summary()
            self.assertEqual(sorted(c["grade"] for c in data["classes"]),list(range(1,13)))
            self.assertEqual(len(data["assignments"]),36)
            self.assertEqual(len(data["learning-materials"]),36)
            for room in data["classes"]:
                tasks = [a for a in data["assignments"] if a["class_room"]==room["id"]]
                self.assertEqual(len(set(a["subject"] for a in tasks)),3)
                for a in tasks:
                    self.assertEqual(a["type"],"essay")
                    material = next(m for m in data["learning-materials"] if m["class_room"]==room["id"] and m["subject"]==a["subject"])
                    response=self.client.get(material["file_url"])
                    self.assertIn(a["subject"],b"".join(response.streaming_content).decode("utf-8-sig"))
                    response.close()

    def test_class_messages(self):
        room = Classroom.objects.get(join_code="EDU10A1")
        first = room.enrollments.get(student__email__startswith="hs.an@")
        base = f"/api/messages/{room.pk}/"
        group = base + "group/"
        teacher = base + str(room.teacher_id) + "/"
        direct = base + str(first.student_id) + "/"
        def send(path, **body):
            return self.client.post(path, body, format="json")
        self.login("gv.minh")
        self.assertEqual(send(group+"create/", name="Hỏi bài").status_code, 200)
        self.assertEqual(send(group, body="Cả lớp").status_code, 200)
        self.login("hs.an")
        self.assertEqual(send(group+"create/", name="Khác").status_code, 404)
        self.assertEqual(send(teacher, body=" ").status_code, 400)
        self.assertEqual(send(teacher, body="Hỏi riêng").status_code, 200)
        self.assertEqual(len(self.client.get(group).json()["items"]), 1)
        self.login("hs.binh")
        self.assertEqual(self.client.get(teacher).json()["items"], [])
        self.assertEqual(self.client.get(direct).json()["items"], [])
        self.assertEqual(send(direct, body="Chào An").status_code, 200)
        self.login("gv.minh")
        items = self.client.get(direct).json()["items"]
        self.assertEqual([m["body"] for m in items], ["Hỏi riêng"])
        def unread():
            return sum(p["unread"] for r in self.client.get("/api/messages/").json() for p in r["peers"])
        self.assertEqual(unread(), 1)
        self.assertEqual(send(direct, read=items[0]["id"]).status_code, 200)
        self.assertEqual(unread(), 0)
        self.office("remove", id=first.pk)
        self.assertEqual(self.client.get(direct).status_code, 404)
        self.login("hs.an")
        self.assertEqual(self.client.get(group).status_code, 404)
        self.assertEqual(send(teacher, body="Test").status_code, 404)
        self.login("ph.an")
        self.assertEqual(self.client.get("/api/messages/").status_code, 403)

    def test_attendance(self):
        self.login("gv.minh")
        room = Classroom.objects.filter(enrollments__status="active").first()
        self.office("period", room=room.pk, day="2026-12-21", period=1,
                    subject="Toán", start_time="07:00", end_time="07:45")
        lesson = room.periods.get()
        marks = {str(e.student_id): "present" for e in room.enrollments.filter(status="active")}
        self.action("attendance", 400, id=lesson.pk, marks={})
        self.action("attendance", 400, id=lesson.pk, marks={**marks, "other": "absent"})
        self.action("attendance", id=lesson.pk, marks=marks)
        student = next(iter(marks))
        marks[student] = "late"
        notes = {student: "Đến muộn 5 phút"}
        self.action("attendance", 400, id=lesson.pk, marks=marks, notes={"other": "abc"})
        self.action("attendance", id=lesson.pk, marks=marks, notes=notes)
        self.action("attendance", id=lesson.pk, marks=marks)
        self.office("cancel-period", 400, id=lesson.pk, room=room.pk)
        def saved(key="attendance"):
            return next(c for c in self.summary()["classes"] if c["id"] == str(room.pk))["periods"][0][key]
        self.assertEqual(saved(), marks)
        self.assertEqual(saved("attendance_notes"), notes)
        self.action("attendance", id=lesson.pk, marks=marks, notes={student: ""})
        self.assertEqual(saved("attendance_notes"), {})
        self.action("attendance", id=lesson.pk, marks=marks, notes=notes)
        self.login("hs.an")
        self.assertIsNone(saved("attendance_notes"))
        self.assertIsNone(saved())
        self.action("attendance", 403, id=lesson.pk, marks=marks)

    def test_teaching_period(self):
        self.login("gv.minh")
        room = self.office("class", name="6A", subject="Toán", grade=6)
        other = self.office("class", name="6B", subject="Toán", grade=6)
        args = dict(day="2027-01-12", period=2, subject="Toán", start_time="08:00", end_time="08:45")
        self.office("period", 400, room=room, **dict(args, end_time="07:30"))
        self.office("period", room=room, **args)
        self.office("period", 400, room=other, **dict(args, period=3, start_time="08:30"))
        self.office("period", 400, room=other, **args)
        def periods():
            return next(c["periods"] for c in self.summary()["classes"] if c["id"] == str(room))
        pk = periods()[0]["id"]
        self.assertEqual(periods()[0]["start_time"], "08:00")
        self.office("period", room=room, id=pk, **dict(args, period=3))
        self.assertEqual(periods()[0]["period"], 3)
        self.office("cancel-period", 404, room=other, id=pk)
        self.office("cancel-period", room=room, id=pk)
        self.assertEqual(periods(), [])

    def test_semester(self):
        from .models import Semester
        self.login("gv.minh")
        args = dict(name="6A", subject="Toán", grade=6, start_year="2026")
        self.office("class", 400, term=5, **args)
        pk = self.office("class", term="1", **args)
        self.office("class", term="1", **args)
        self.assertEqual(Semester.objects.count(), 1)
        self.office("edit-class", room=pk, term="2", **args)
        row = next(c for c in self.summary()["classes"] if c["id"] == str(pk))
        self.assertEqual(row["semester_label"], "Học kỳ II · 2026–2027")
        self.assertEqual(row["term"], 2)
        self.assertEqual(row["start_year"], 2026)
        self.assertEqual(Semester.objects.count(), 2)
        self.office("edit-class", room=pk, term="4", **args)
        row = next(c for c in self.summary()["classes"] if c["id"] == str(pk))
        self.assertEqual(row["semester_label"], "Kỳ ngoại khóa · 2026–2027")

    def test_exam_windows(self):
        from datetime import timedelta
        from django.utils import timezone
        self.login("gv.minh")
        room = Classroom.objects.get(join_code="EDU10A1")
        args = dict(room=room.pk, title="Giữa kỳ", minutes=45, kind="exam", format="quiz",
                    questions=[dict(content="2+2?", A="4", B="1", C="2", D="3", answer="A")])
        pk = self.action("exam", mode="draft", **args)
        self.action("exam", id=pk, mode="draft", **dict(args, title="Giữa kỳ I"))
        self.login("hs.an")
        self.assertFalse(any(a["id"]==str(pk) for a in self.summary()["assignments"]))
        url = f"/api/exams/{pk}/"
        self.assertEqual(self.client.get(url).status_code, 404)
        self.action("publish-exam",403,id=pk,mode="open")
        self.login("gv.minh")
        start = timezone.now()+timedelta(hours=2)
        self.action("publish-exam",id=pk,mode="schedule",start=start.isoformat())
        self.action("publish-exam",404,id=pk,mode="open")
        essay = self.action("exam",mode="draft",**dict(args,format="essay",prompt="Tự luận"))
        self.action("publish-exam",id=essay,mode="open")
        self.login("hs.an")
        self.assertEqual(self.client.get(url).json()["questions"], [])
        self.assertFalse(any(q["assignment"]==str(pk) for q in self.summary()["questions"]))
        self.action("submit",400,id=pk,answers={})
        self.action("submit",id=essay,text="Bài làm")
        with patch("core.workflow.timezone.now",return_value=start):
            q=self.client.get(url).json()["questions"][0]
            self.assertNotIn("correct_answer",q)
            self.action("submit",id=pk,answers={q["id"]:"A"})
            self.action("submit",400,id=pk,answers={q["id"]:"A"})
        self.login("hs.binh")
        with patch("core.workflow.timezone.now",return_value=start+timedelta(minutes=45)):
            self.assertEqual(self.client.get(url).json()["questions"], [])
            self.action("submit",400,id=pk,answers={q["id"]:"A"})

    def test_deadline_reminder(self):
        from datetime import timedelta
        from django.utils import timezone
        from .models import Assignment, AlertNotification
        self.login("gv.minh")
        pk = self.action("essay", room=Classroom.objects.first().pk, title="Ôn tập",
                         prompt="Tự luận", due="2099-01-01T00:00:00Z")
        self.login("hs.binh")
        self.action("submit", id=pk, text="Bài nộp sớm")
        due = timezone.now() + timedelta(hours=5)
        Assignment.objects.filter(pk=pk).update(due_date=due)
        reminders = AlertNotification.objects.filter(target_id=pk, alert_type="deadline")
        self.summary()
        self.assertFalse(reminders.exists())
        self.login("hs.an")
        with patch("core.reminders.timezone.now", return_value=due-timedelta(hours=5,seconds=1)):
            self.summary()
        with patch("core.reminders.timezone.now", return_value=due):
            self.summary()
        self.assertFalse(reminders.exists())
        with patch("core.reminders.timezone.now", return_value=due-timedelta(hours=5)):
            self.client.get("/api/notifications/status/")
        self.assertEqual(reminders.count(), 1)
        self.summary()
        self.assertFalse(reminders.get().is_read)
        self.action("submit", id=pk, text="Đã làm")
        self.assertTrue(reminders.get().is_read)

    def test_student_notifications(self):
        room = Classroom.objects.first()
        self.login("gv.minh")
        update = dict(room=room.pk, grade=10, subject=room.subject, name=room.name, schedule="Thứ hai")
        self.office("edit-class", **update)
        self.office("edit-class", **update)
        self.action("announce", room=room.pk, message="Nhớ mang vở")
        task = self.action("essay",room=room.pk,title="Ôn tập",prompt="Tự luận",due="2099-01-01T00:00:00Z")
        self.login("hs.an")
        notices=self.summary()["alerts-notifications"]
        self.assertEqual(len(notices),3)
        self.assertEqual(notices[-1]["target_id"],str(task))
        self.assertEqual(self.client.get("/api/notifications/status/").data["unread"],3)
        item=self.action("submit",id=task,text="Bài làm")
        self.action("read",id=notices[0]["id"])
        self.action("read-all")
        self.login("gv.minh")
        self.action("grade",id=item,score="8",feedback="Tốt")
        self.login("hs.binh")
        self.action("read",404,id=notices[0]["id"])
        self.action("announce",403,room=room.pk,message="Test")
        self.assertEqual(len(self.summary()["alerts-notifications"]),3)
        self.login("hs.an")
        self.assertEqual(self.client.get("/api/notifications/status/").data["unread"],1)
        self.assertEqual(self.summary()["alerts-notifications"][-1]["alert_type"],"grade")
