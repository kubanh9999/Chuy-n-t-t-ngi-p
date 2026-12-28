from django.conf import settings
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.db import connection, transaction


class Command(BaseCommand):
    help = "Chuẩn bị SQLite và tài khoản mẫu trên máy phát triển."

    def handle(self, *args, **options):
        if not settings.DEBUG or connection.vendor != "sqlite":
            raise CommandError("Chỉ dùng cho SQLite cục bộ với DEBUG=1 và USE_SQLITE=1.")
        call_command("migrate", interactive=False, stdout=self.stdout)
        from core.models import User

        with transaction.atomic():
            if User.objects.exists():
                self.stdout.write("Đã có tài khoản. Giữ nguyên dữ liệu và mật khẩu hiện tại.")
                return
            for command in ("seed_eduspace", "seed_school", "refresh_progress"):
                call_command(command, stdout=self.stdout)
            for user in User.objects.select_related("role").order_by("email"):
                self.stdout.write(f"{user.role.name}: {user.email}")
        self.stdout.write(self.style.SUCCESS("Mật khẩu demo: EduSpace@2026"))
