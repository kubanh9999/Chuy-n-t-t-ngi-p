from django.urls import path, include
from rest_framework.routers import DefaultRouter

from . import auth, workflow
from .views import (
    RoleViewSet, UserViewSet, ParentStudentLinkViewSet,
    AuditLogViewSet, ClassroomViewSet, ClassEnrollmentViewSet,
    LearningMaterialViewSet, DocumentChunkViewSet,
    AssignmentViewSet, QuestionViewSet, SubmissionViewSet,
    AIChatSessionViewSet, AIChatMessageViewSet,
    LearningAnalyticViewSet, AlertNotificationViewSet,

)

router = DefaultRouter()

router.register("roles", RoleViewSet)
router.register("users", UserViewSet)
router.register("parent-student-links", ParentStudentLinkViewSet)
router.register("audit-logs", AuditLogViewSet)
router.register("classes", ClassroomViewSet)
router.register("class-enrollments", ClassEnrollmentViewSet)
router.register("learning-materials", LearningMaterialViewSet)
router.register("document-chunks", DocumentChunkViewSet)
router.register("assignments", AssignmentViewSet)
router.register("questions", QuestionViewSet)
router.register("submissions", SubmissionViewSet)
router.register("ai-chat-sessions", AIChatSessionViewSet)
router.register("ai-chat-messages", AIChatMessageViewSet)
router.register("learning-analytics", LearningAnalyticViewSet)
router.register("alerts-notifications", AlertNotificationViewSet)

urlpatterns = [
    path("reset/", auth.reset),
    path("me/", auth.me),
    path("login/", auth.login),
    path("logout/", auth.logout),
    path("summary/", workflow.summary),
    path("action/<slug:operation>/", workflow.action),
    path("download/<uuid:pk>/", workflow.download),
    path("", include(router.urls)),
]