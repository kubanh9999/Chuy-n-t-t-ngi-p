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


class PeriodSerializer(serializers.Serializer):
    attendance = serializers.SerializerMethodField()
    attendance_notes = serializers.SerializerMethodField()

    def get_attendance_notes(self, lesson):
        request = self.context.get("request")
        if request and request.user.pk == lesson.teacher_id:
            return lesson.attendance_notes
        return None

    def get_attendance(self, lesson):
        request = self.context.get("request")
        if request and request.user.pk == lesson.teacher_id:
            return lesson.attendance
        return None

    start_time = serializers.TimeField(format="%H:%M", allow_null=True)
    end_time = serializers.TimeField(format="%H:%M", allow_null=True)
    id = serializers.UUIDField()
    day = serializers.DateField()
    period = serializers.IntegerField()
    subject = serializers.CharField()
    location = serializers.CharField()


class ClassroomSerializer(serializers.ModelSerializer):
    periods = PeriodSerializer(many=True, read_only=True)
    school_level = serializers.ReadOnlyField()
    semester_label = serializers.StringRelatedField(source="semester")
    start_year = serializers.IntegerField(source="semester.start_year", default=None, read_only=True)
    term = serializers.IntegerField(source="semester.term", default=None, read_only=True)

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
