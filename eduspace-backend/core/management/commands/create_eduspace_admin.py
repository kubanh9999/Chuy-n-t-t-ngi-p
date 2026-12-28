from getpass import getpass
from django.contrib.auth.hashers import make_password
from django.contrib.auth.password_validation import validate_password
from django.core.management.base import BaseCommand, CommandError
from django.core.validators import validate_email
from django.db import transaction
from core.models import User, Role


class Command(BaseCommand):
    help = "Tạo quản trị viên EduSpace, không tạo tài khoản mẫu"

    def add_arguments(self, parser):
        parser.add_argument("email")

    @transaction.atomic
    def handle(self, email, **options):
        email = email.strip().lower()
        validate_email(email)
        if User.objects.filter(email__iexact=email).exists():
            raise CommandError("Email đã tồn tại.")
        password = getpass("Mật khẩu: ")
        validate_password(password)
        if getpass("Nhập lại: ") != password:
            raise CommandError("Mật khẩu không khớp.")
        roles = {
            name: Role.objects.get_or_create(name=name)[0]
            for name in ["Admin", "Teacher", "Student", "Parent"]
        }
        User.objects.create(
            email=email,
            full_name="Quản trị viên",
            role=roles["Admin"],
            password_hash=make_password(password),
        )
        self.stdout.write("Đã tạo tài khoản quản trị EduSpace.")
