from datetime import timedelta

from django.utils import timezone

from .models import AlertNotification, Assignment


def remind_student(student, now=None):
    if not student.is_active or student.role.name.upper() != "STUDENT":
        return
    now = now or timezone.now()
    pending = Assignment.objects.filter(
        exam_kind="",
        class_room__enrollments__student=student,
        class_room__enrollments__status="active",
        due_date__gt=now, due_date__lte=now + timedelta(hours=5),
    ).exclude(pk__in=student.submissions.exclude(status="draft").values("assignment_id")).exclude(
        pk__in=student.received_alerts.filter(alert_type="deadline", target_id__isnull=False).values("target_id")
    )
    for task in pending:
        due = timezone.localtime(task.due_date)
        AlertNotification.objects.get_or_create(
            recipient=student, target_id=task.pk, alert_type="deadline",
            defaults={"student": student, "class_room_id": task.class_room_id,
                      "message": f"{task.subject} · {task.title}. Hạn nộp lúc {due:%H:%M ngày %d/%m/%Y}."},
        )
