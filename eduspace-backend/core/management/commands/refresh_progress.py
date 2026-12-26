from django.core.management.base import BaseCommand
from django.db import transaction
from core.models import ClassEnrollment
from core.workflow import update_progress


class Command(BaseCommand):
    help = "Cập nhật tiến độ và cảnh báo cho các học sinh còn trong lớp"

    def handle(self, *args, **options):
        for row in (
            ClassEnrollment.objects.filter(status="active")
            .select_related("student", "class_room")
            .iterator()
        ):
            with transaction.atomic():
                update_progress(row.student, row.class_room)
