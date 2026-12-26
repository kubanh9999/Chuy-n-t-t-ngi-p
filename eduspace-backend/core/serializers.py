from rest_framework import serializers
from .models import (
    Role, User, ParentStudentLink, AuditLog, Classroom, ClassEnrollment,
    LearningMaterial, DocumentChunk, Assignment, Question, Submission,
    AIChatSession, AIChatMessage, LearningAnalytic, AlertNotification,
)


class RoleSerializer(serializers.ModelSerializer):
    class Meta:
        model = Role
        fields = "__all__"


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = "__all__"
        extra_kwargs = {"password_hash": {"write_only": True}}


class ParentStudentLinkSerializer(serializers.ModelSerializer):
    class Meta:
        model = ParentStudentLink
        fields = "__all__"


class AuditLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = AuditLog
        fields = "__all__"


class ClassroomSerializer(serializers.ModelSerializer):
    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get("request")
        if not request or request.user.role.name.upper() not in ("ADMIN", "TEACHER"):
            fields.pop("join_code", None)
        return fields

    class Meta:
        model = Classroom
        fields = "__all__"


class ClassEnrollmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = ClassEnrollment
        fields = "__all__"


class LearningMaterialSerializer(serializers.ModelSerializer):
    class Meta:
        model = LearningMaterial
        fields = "__all__"


class DocumentChunkSerializer(serializers.ModelSerializer):
    class Meta:
        model = DocumentChunk
        fields = "__all__"


class AssignmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Assignment
        fields = "__all__"


class QuestionSerializer(serializers.ModelSerializer):
    def get_fields(self):
        fields = super().get_fields()
        request = self.context.get("request")
        if not request or request.user.role.name.upper() not in ("ADMIN", "TEACHER"):
            fields.pop("correct_answer", None)
        return fields

    class Meta:
        model = Question
        fields = "__all__"


class SubmissionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Submission
        fields = "__all__"


class AIChatSessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIChatSession
        fields = "__all__"


class AIChatMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIChatMessage
        fields = "__all__"


class LearningAnalyticSerializer(serializers.ModelSerializer):
    class Meta:
        model = LearningAnalytic
        fields = "__all__"


class AlertNotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = AlertNotification
        fields = "__all__"
