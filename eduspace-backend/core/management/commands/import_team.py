import hashlib
import os

from django.apps import apps
from django.conf import settings
from django.contrib.auth.hashers import check_password, make_password
from django.core.files.storage import FileSystemStorage, default_storage
from django.core.management.base import BaseCommand, CommandError
from django.core.management.color import no_style
from django.db import connection, transaction

from core.models import LearningMaterial, Submission, User


def digest(storage, path):
    checksum = hashlib.sha256()
    with storage.open(path, "rb") as stream:
        for block in stream.chunks():
            checksum.update(block)
    return checksum.digest()


def attachments():
    for row in LearningMaterial.objects.using("source").filter(file_url__startswith="/api/download/"):
        yield f"materials/{row.pk}.{row.file_type}"
    for row in Submission.objects.using("source").filter(content_url__startswith="/api/submission-file/"):
        yield f"submissions/{row.pk}"


class Command(BaseCommand):
    help = "Copy local EduSpace data into an empty team database. Sessions are excluded."

    def handle(self, *args, **options):
        if "source" not in settings.DATABASES or not settings.HOSTED:
            raise CommandError("Use hosted settings with EDUSPACE_IMPORT_LOCAL=1 on the source machine.")
        models = list(apps.get_app_config("core").get_models(include_auto_created=True))
        files = FileSystemStorage(location=settings.BASE_DIR / "uploads")
        with transaction.atomic(using="source"), transaction.atomic():
            if any(model.objects.exists() for model in models):
                raise CommandError("Đích đã có dữ liệu. Không ghi đè.")
            if not User.objects.using("source").exists():
                raise CommandError("Không có tài khoản nguồn.")
            copied = 0
            for model in models:
                rows = model.objects.using("source").all()
                for obj in rows.iterator():
                    if model is User and check_password("EduSpace@2026", obj.password_hash):
                        key = "TEAM_PASSWORD_" + obj.email.split("@")[0].replace(".", "_").upper()
                        password = os.environ.get(key, "")
                        if len(password) < 16:
                            raise CommandError(f"Set a private password of at least 16 characters in {key}.")
                        obj.password_hash = make_password(password)
                    obj.save_base(raw=True, force_insert=True, using="default")
                    copied += 1
                if rows.count() != model.objects.count():
                    raise CommandError(f"Count mismatch: {model._meta.label}")
            connection.check_constraints()
            with connection.cursor() as cursor:
                for sql in connection.ops.sequence_reset_sql(no_style(), models):
                    cursor.execute(sql)
            paths = list(attachments())
            for path in paths:
                expected = digest(files, path)
                if not default_storage.exists(path):
                    with files.open(path) as stream:
                        if default_storage.save(path, stream) != path:
                            raise CommandError(f"Unexpected storage path: {path}")
                if expected != digest(default_storage, path):
                    raise CommandError(f"File mismatch: {path}")
        self.stdout.write(f"Verified {copied} records and {len(paths)} files.")
