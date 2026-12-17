
from rest_framework import viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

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


class RoleViewSet(viewsets.ModelViewSet):
    queryset = Role.objects.all()
    serializer_class = RoleSerializer


class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.select_related("role").all()
    serializer_class = UserSerializer


class ParentStudentLinkViewSet(viewsets.ModelViewSet):
    queryset = ParentStudentLink.objects.select_related(
        "parent", "student"
    ).all()
    serializer_class = ParentStudentLinkSerializer


class AuditLogViewSet(viewsets.ModelViewSet):
    queryset = AuditLog.objects.select_related("user").all()
    serializer_class = AuditLogSerializer


class ClassroomViewSet(viewsets.ModelViewSet):
    queryset = Classroom.objects.select_related("teacher").all()
    serializer_class = ClassroomSerializer


class ClassEnrollmentViewSet(viewsets.ModelViewSet):
    queryset = ClassEnrollment.objects.select_related(
        "class_room", "student"
    ).all()
    serializer_class = ClassEnrollmentSerializer


class LearningMaterialViewSet(viewsets.ModelViewSet):
    queryset = LearningMaterial.objects.select_related(
        "class_room", "uploaded_by"
    ).all()
    serializer_class = LearningMaterialSerializer


class DocumentChunkViewSet(viewsets.ModelViewSet):
    queryset = DocumentChunk.objects.select_related("material").all()
    serializer_class = DocumentChunkSerializer


class AssignmentViewSet(viewsets.ModelViewSet):
    queryset = Assignment.objects.select_related(
        "class_room", "created_by"
    ).all()
    serializer_class = AssignmentSerializer


class QuestionViewSet(viewsets.ModelViewSet):
    queryset = Question.objects.select_related("assignment").all()
    serializer_class = QuestionSerializer


class SubmissionViewSet(viewsets.ModelViewSet):
    queryset = Submission.objects.select_related(
        "assignment", "student"
    ).all()
    serializer_class = SubmissionSerializer


class AIChatSessionViewSet(viewsets.ModelViewSet):
    queryset = AIChatSession.objects.select_related(
        "student", "class_room"
    ).all()
    serializer_class = AIChatSessionSerializer


class AIChatMessageViewSet(viewsets.ModelViewSet):
    queryset = AIChatMessage.objects.select_related("session").all()
    serializer_class = AIChatMessageSerializer


class LearningAnalyticViewSet(viewsets.ModelViewSet):
    queryset = LearningAnalytic.objects.select_related(
        "student", "class_room"
    ).all()
    serializer_class = LearningAnalyticSerializer


class AlertNotificationViewSet(viewsets.ModelViewSet):
    queryset = AlertNotification.objects.select_related(
        "recipient", "student", "class_room"
    ).all()
    serializer_class = AlertNotificationSerializer


class EduSpaceSummaryAPIView(APIView):
    """API tổng hợp dữ liệu cho Dashboard."""

    def get(self, request):
        return Response({
            "counts": {
                "roles": Role.objects.count(),
                "users": User.objects.count(),
                "classes": Classroom.objects.count(),
                "enrollments": ClassEnrollment.objects.count(),
                "materials": LearningMaterial.objects.count(),
                "chunks": DocumentChunk.objects.count(),
                "assignments": Assignment.objects.count(),
                "questions": Question.objects.count(),
                "submissions": Submission.objects.count(),
                "ai_chat_sessions": AIChatSession.objects.count(),
                "ai_chat_messages": AIChatMessage.objects.count(),
                "learning_analytics": LearningAnalytic.objects.count(),
                "alerts_notifications": AlertNotification.objects.count(),
                "audit_logs": AuditLog.objects.count(),
            },
            "classes": ClassroomSerializer(
                Classroom.objects.select_related("teacher").all(),
                many=True
            ).data,
            "assignments": AssignmentSerializer(
                Assignment.objects.select_related(
                    "class_room", "created_by"
                ).all(),
                many=True
            ).data,
        })
