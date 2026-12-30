import uuid
from django.db import models


class Role(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=50, unique=True)
    description = models.TextField(blank=True, null=True)

    class Meta:
        db_table = "roles"

    def __str__(self):
        return self.name


class School(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    name = models.CharField(max_length=150, unique=True)


class User(models.Model):
    school = models.ForeignKey(School, default=uuid.UUID(int=1), on_delete=models.PROTECT)
    grade = models.PositiveSmallIntegerField(null=True, blank=True)
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    role = models.ForeignKey(
        Role,
        on_delete=models.PROTECT,
        db_column="role_id",
        related_name="users",
    )
    full_name = models.CharField(max_length=120)
    education_code = models.CharField(max_length=8, unique=True, null=True, blank=True)
    email = models.EmailField(max_length=150, unique=True)
    is_authenticated = True
    password_hash = models.TextField()
    avatar_url = models.TextField(blank=True, null=True)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "users"

    def __str__(self):
        return f"{self.full_name} ({self.email})"


class ParentStudentLink(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    parent = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        db_column="parent_id",
        related_name="parent_links",
    )
    student = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        db_column="student_id",
        related_name="student_parent_links",
    )
    relationship = models.CharField(max_length=50)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "parent_student_links"
        unique_together = ("parent", "student")


class AuditLog(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="user_id",
        related_name="audit_logs",
    )
    action = models.CharField(max_length=100)
    resource_type = models.CharField(max_length=50)
    resource_id = models.UUIDField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "audit_logs"


class Semester(models.Model):
    start_year = models.PositiveSmallIntegerField()
    term = models.PositiveSmallIntegerField(choices=[(1, "Học kỳ I"), (2, "Học kỳ II"), (3, "Học kỳ hè"), (4, "Kỳ ngoại khóa")])

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["start_year", "term"], name="unique_school_semester")
        ]

    def __str__(self):
        return f"{self.get_term_display()} · {self.start_year}–{self.start_year + 1}"


class ClassChatGroup(models.Model):
    room = models.OneToOneField("Classroom", on_delete=models.CASCADE, related_name="chat_group")
    name = models.CharField(max_length=100)


class ClassMessage(models.Model):
    room = models.ForeignKey("Classroom", on_delete=models.CASCADE, related_name="class_messages")
    sender = models.ForeignKey(User, on_delete=models.CASCADE, related_name="sent_class_messages")
    # A null recipient denotes the whole class.
    recipient = models.ForeignKey(User, null=True, on_delete=models.CASCADE, related_name="direct_messages")
    body = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    unread_by = models.ManyToManyField(User, related_name="unread_class_messages")

    class Meta:
        indexes = [models.Index(fields=["room", "recipient", "sender", "id"])]


class TeachingPeriod(models.Model):
    attendance = models.JSONField(default=dict, blank=True)
    attendance_notes = models.JSONField(default=dict, blank=True)
    start_time = models.TimeField(null=True, blank=True)
    end_time = models.TimeField(null=True, blank=True)
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    room = models.ForeignKey("Classroom", on_delete=models.CASCADE, related_name="periods")
    teacher = models.ForeignKey(User, on_delete=models.CASCADE)
    day = models.DateField()
    period = models.PositiveSmallIntegerField()
    subject = models.CharField(max_length=100)
    location = models.CharField(max_length=80, blank=True)

    class Meta:
        ordering = ["day", "period"]
        constraints = [
            models.UniqueConstraint(fields=["teacher", "day", "period"], name="unique_teacher_period")
        ]


class Classroom(models.Model):
    semester = models.ForeignKey(Semester, null=True, blank=True, on_delete=models.PROTECT, related_name="classes")
    grade = models.PositiveSmallIntegerField(null=True, blank=True, choices=[(n, f"Lớp {n}") for n in range(1, 13)])

    @property
    def school_level(self):
        if self.grade is None:
            return "Chưa phân khối"
        return "Tiểu học" if self.grade <= 5 else "THCS" if self.grade <= 9 else "THPT"

    schedule = models.CharField(max_length=200, blank=True, default="")
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    teacher = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        db_column="teacher_id",
        related_name="teaching_classes",
    )
    name = models.CharField(max_length=150)
    subject = models.CharField(max_length=100)
    join_code = models.CharField(max_length=12, unique=True)
    description = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "classes"

    def __str__(self):
        return self.name


class ClassEnrollment(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    class_room = models.ForeignKey(
        Classroom,
        on_delete=models.CASCADE,
        db_column="class_id",
        related_name="enrollments",
    )
    student = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        db_column="student_id",
        related_name="class_enrollments",
    )
    status = models.CharField(max_length=20, default="active")
    enrolled_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "class_enrollments"
        unique_together = ("class_room", "student")


class Assignment(models.Model):
    exam_kind = models.CharField(max_length=12, blank=True, default="")
    opens_at = models.DateTimeField(null=True, blank=True)
    duration_minutes = models.PositiveSmallIntegerField(null=True, blank=True)
    subject = models.CharField(max_length=100, blank=True, default="")
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    class_room = models.ForeignKey(
        Classroom,
        on_delete=models.CASCADE,
        db_column="class_id",
        related_name="assignments",
    )
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="created_by",
        related_name="created_assignments",
    )
    title = models.CharField(max_length=200)
    type = models.CharField(max_length=30)
    is_ai_generated = models.BooleanField(default=False)
    due_date = models.DateTimeField(blank=True, null=True)
    max_score = models.DecimalField(max_digits=5, decimal_places=2, default=10.00)

    class Meta:
        db_table = "assignments"

    def __str__(self):
        return self.title


class Question(models.Model):
    position = models.PositiveSmallIntegerField(default=0)
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    assignment = models.ForeignKey(
        Assignment,
        on_delete=models.CASCADE,
        db_column="assignment_id",
        related_name="questions",
    )
    content = models.TextField()
    question_type = models.CharField(max_length=30)
    options_json = models.JSONField(blank=True, null=True)
    correct_answer = models.TextField(blank=True, null=True)
    points = models.DecimalField(max_digits=5, decimal_places=2, default=1.00)

    class Meta:
        db_table = "questions"


class Submission(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    assignment = models.ForeignKey(
        Assignment,
        on_delete=models.CASCADE,
        db_column="assignment_id",
        related_name="submissions",
    )
    student = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        db_column="student_id",
        related_name="submissions",
    )
    content_url = models.TextField(blank=True, null=True)
    answers_json = models.JSONField(blank=True, null=True)
    score = models.DecimalField(max_digits=5, decimal_places=2, blank=True, null=True)
    ai_feedback = models.TextField(blank=True, null=True)
    status = models.CharField(max_length=20, default="draft")
    submitted_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "submissions"


class LearningMaterial(models.Model):
    subject = models.CharField(max_length=100, blank=True, default="")
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    class_room = models.ForeignKey(
        Classroom,
        on_delete=models.CASCADE,
        db_column="class_id",
        related_name="learning_materials",
    )
    uploaded_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        db_column="uploaded_by",
        related_name="uploaded_materials",
    )
    title = models.CharField(max_length=200)
    file_url = models.TextField()
    file_type = models.CharField(max_length=20)
    embedding_status = models.CharField(max_length=25, default="pending")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "learning_materials"


class DocumentChunk(models.Model):
    embedding = models.JSONField(null=True, blank=True)
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    material = models.ForeignKey(
        LearningMaterial,
        on_delete=models.CASCADE,
        db_column="material_id",
        related_name="chunks",
    )
    chunk_index = models.IntegerField()
    content_text = models.TextField()
    vector_id = models.CharField(max_length=100, unique=True, blank=True, null=True)
    token_count = models.IntegerField(default=0)

    class Meta:
        db_table = "document_chunks"
        unique_together = ("material", "chunk_index")


class AIChatSession(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    student = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        db_column="student_id",
        related_name="ai_chat_sessions",
    )
    class_room = models.ForeignKey(
        Classroom,
        on_delete=models.CASCADE,
        db_column="class_id",
        related_name="ai_chat_sessions",
    )
    title = models.CharField(max_length=200, blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "ai_chat_sessions"


class AIChatMessage(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    session = models.ForeignKey(
        AIChatSession,
        on_delete=models.CASCADE,
        db_column="session_id",
        related_name="messages",
    )
    sender_role = models.CharField(max_length=20)
    content = models.TextField()
    cited_chunks_json = models.JSONField(blank=True, null=True)
    socratic_hint_level = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "ai_chat_messages"


class LearningAnalytic(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    student = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        db_column="student_id",
        related_name="learning_analytics",
    )
    class_room = models.ForeignKey(
        Classroom,
        on_delete=models.CASCADE,
        db_column="class_id",
        related_name="learning_analytics",
    )
    avg_score = models.DecimalField(max_digits=5, decimal_places=2, default=0.00)
    submission_rate = models.DecimalField(max_digits=5, decimal_places=2, default=0.00)
    risk_level = models.CharField(max_length=20, default="low")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "learning_analytics"
        unique_together = ("student", "class_room")


class AlertNotification(models.Model):
    target_id = models.UUIDField(null=True, blank=True)
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    recipient = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        db_column="recipient_id",
        related_name="received_alerts",
    )
    student = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        db_column="student_id",
        related_name="student_alerts",
    )
    class_room = models.ForeignKey(
        Classroom,
        on_delete=models.CASCADE,
        db_column="class_id",
        related_name="alerts",
    )
    alert_type = models.CharField(max_length=30)
    message = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "alerts_notifications"
        constraints = [
            models.UniqueConstraint(fields=["recipient", "target_id"],
                                    condition=models.Q(alert_type="deadline"),
                                    name="one_deadline_per_student_task")
        ]


class Application(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    school = models.ForeignKey(School, on_delete=models.PROTECT)
    full_name = models.CharField(max_length=120)
    email = models.EmailField(max_length=150, unique=True)
    grade = models.PositiveSmallIntegerField()
    phone = models.CharField(max_length=30)
    note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    submitted = models.BooleanField(default=False)
    student = models.OneToOneField(User, null=True, on_delete=models.PROTECT)
    campaign = models.ForeignKey("AdmissionCampaign", null=True, blank=True, on_delete=models.SET_NULL, related_name="applications")
    application_code = models.CharField(max_length=20, unique=True, null=True, blank=True)
    status = models.CharField(max_length=30, default="new")
    documents = models.JSONField(default=list, blank=True)


class AdmissionCampaign(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    school = models.ForeignKey(School, on_delete=models.PROTECT, related_name="admission_campaigns")
    name = models.CharField(max_length=150)
    opens_at = models.DateTimeField()
    closes_at = models.DateTimeField()
    quota = models.PositiveIntegerField(default=0)
    is_public = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
