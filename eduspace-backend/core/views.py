from rest_framework import viewsets
from django.db.models import Q

from .models import (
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
    Submission,
    User,
)

from .serializers import (
    AIChatMessageSerializer,
    AIChatSessionSerializer,
    AlertNotificationSerializer,
    AssignmentSerializer,
    AuditLogSerializer,
    ClassEnrollmentSerializer,
    ClassroomSerializer,
    DocumentChunkSerializer,
    LearningAnalyticSerializer,
    LearningMaterialSerializer,
    ParentStudentLinkSerializer,
    QuestionSerializer,
    RoleSerializer,
    SubmissionSerializer,
    UserSerializer,
)


def scope(user, qs):
    role = user.role.name.upper()
    model = qs.model
    if role == "ADMIN":
        return qs
    if role == "TRAINING":
        if model == User:
            return qs.filter(school_id=user.school_id, role__name__in=["Teacher", "Student"])
        if model == Classroom:
            return qs.filter(teacher__school_id=user.school_id)
        if model == ClassEnrollment:
            return qs.filter(class_room__teacher__school_id=user.school_id, student__school_id=user.school_id)
        if model == Role:
            return qs.filter(name__in=["Teacher", "Student"])
        return qs.none()
    teacher = role == "TEACHER"
    children = ParentStudentLink.objects.filter(parent=user).values("student")
    rooms = Classroom.objects.all()
    if teacher:
        rooms = rooms.filter(teacher=user)
        students = ClassEnrollment.objects.filter(class_room__in=rooms).values(
            "student"
        )
    elif role in ("PARENT", "STUDENT"):
        students = children if role == "PARENT" else [user.pk]
        rooms = rooms.filter(
            enrollments__student__in=students, enrollments__status="active"
        )
    else:
        return qs.none()
    if model == User:
        return qs.filter(Q(pk=user.pk) | Q(pk__in=students))
    if model == Classroom:
        return qs.filter(pk__in=rooms)
    if model == ParentStudentLink:
        return qs.filter(parent=user) if role == "PARENT" else qs.none()
    if model == AlertNotification:
        return qs.filter(recipient=user, student__in=students, class_room__in=rooms)
    if model == ClassEnrollment and teacher:
        return qs.filter(class_room__in=rooms)
    if model in (ClassEnrollment, LearningAnalytic):
        return qs.filter(class_room__in=rooms, student__in=students)
    if model in (Assignment, LearningMaterial):
        if model == Assignment and not teacher:
            qs = qs.filter(Q(exam_kind="") | Q(opens_at__isnull=False))
        return qs.filter(class_room__in=rooms)
    if model == Question:
        if not teacher:
            qs = qs.filter(assignment__exam_kind="")
        return qs.filter(assignment__class_room__in=rooms)
    if model == Submission:
        return qs.filter(assignment__class_room__in=rooms, student__in=students)
    if model == AIChatSession:
        return qs.filter(student=user, class_room__in=rooms)
    if model == AIChatMessage:
        return qs.filter(session__student=user, session__class_room__in=rooms)
    return qs.none()


class ScopedViewSet(viewsets.ReadOnlyModelViewSet):
    def get_queryset(self):
        return scope(self.request.user, super().get_queryset()).order_by("pk")


class RoleViewSet(ScopedViewSet):
    queryset = Role.objects.all()
    serializer_class = RoleSerializer


class UserViewSet(ScopedViewSet):
    queryset = User.objects.select_related("role").all()
    serializer_class = UserSerializer


class ParentStudentLinkViewSet(ScopedViewSet):
    queryset = ParentStudentLink.objects.select_related("parent", "student").all()
    serializer_class = ParentStudentLinkSerializer


class AuditLogViewSet(ScopedViewSet):
    queryset = AuditLog.objects.select_related("user").all()
    serializer_class = AuditLogSerializer


class ClassroomViewSet(ScopedViewSet):
    queryset = Classroom.objects.select_related("teacher", "semester").prefetch_related("periods")
    serializer_class = ClassroomSerializer


class ClassEnrollmentViewSet(ScopedViewSet):
    queryset = ClassEnrollment.objects.select_related("class_room", "student").all()
    serializer_class = ClassEnrollmentSerializer


class LearningMaterialViewSet(ScopedViewSet):
    queryset = LearningMaterial.objects.select_related(
        "class_room", "uploaded_by"
    ).all()
    serializer_class = LearningMaterialSerializer


class DocumentChunkViewSet(ScopedViewSet):
    queryset = DocumentChunk.objects.select_related("material").all()
    serializer_class = DocumentChunkSerializer


class AssignmentViewSet(ScopedViewSet):
    queryset = Assignment.objects.select_related("class_room", "created_by").all()
    serializer_class = AssignmentSerializer


class QuestionViewSet(ScopedViewSet):
    queryset = Question.objects.select_related("assignment").all()
    serializer_class = QuestionSerializer


class SubmissionViewSet(ScopedViewSet):
    queryset = Submission.objects.select_related("assignment", "student").all()
    serializer_class = SubmissionSerializer


class AIChatSessionViewSet(ScopedViewSet):
    queryset = AIChatSession.objects.select_related("student", "class_room").all()
    serializer_class = AIChatSessionSerializer


class AIChatMessageViewSet(ScopedViewSet):
    queryset = AIChatMessage.objects.select_related("session").all()
    serializer_class = AIChatMessageSerializer


class LearningAnalyticViewSet(ScopedViewSet):
    queryset = LearningAnalytic.objects.select_related("student", "class_room").all()
    serializer_class = LearningAnalyticSerializer


class AlertNotificationViewSet(ScopedViewSet):
    queryset = AlertNotification.objects.select_related(
        "recipient", "student", "class_room"
    ).all()
    serializer_class = AlertNotificationSerializer
