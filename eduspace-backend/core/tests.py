from django.test import TestCase, override_settings
from django.core.management import call_command
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient
from tempfile import TemporaryDirectory
from unittest.mock import patch
from .models import Classroom
from io import StringIO


@override_settings(
    DEBUG=True, PASSWORD_HASHERS=["django.contrib.auth.hashers.MD5PasswordHasher"]
)
class WorkflowTest(TestCase):
    def setUp(self):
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
        room = self.action("class", name="Test", subject="Tin")
        quiz = self.action(
            "quiz",
            room=room,
            title="Quiz",
            due="2099-01-01T00:00:00Z",
            questions=[dict(content="2+2", A="4", B="5", C="6", D="7", answer="A")],
        )
        self.login("hs.an")
        self.assertNotIn(str(quiz), str(self.summary()))
        self.action("join", code=Classroom.objects.get(pk=room).join_code)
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
            404,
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
        self.action("delete-class", 400, room=Classroom.objects.first().pk)
        pk = self.action("class", name="Test", subject="Math", schedule="Monday")
        self.assertEqual(Classroom.objects.get(pk=pk).schedule, "Monday")
        self.action("delete-class", room=pk)
        self.assertFalse(Classroom.objects.filter(pk=pk).exists())
