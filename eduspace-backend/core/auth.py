from django.contrib.auth.models import AnonymousUser
from django.contrib.auth.hashers import check_password, make_password
from django.middleware.csrf import get_token, rotate_token
from .session import stamp
from rest_framework.authentication import SessionAuthentication
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle

from .models import User, AuditLog


class LoginRate(AnonRateThrottle):
    rate = "15/min"


def profile(user):
    if not user.is_authenticated:
        return None
    return dict(
        id=user.pk,
        full_name=user.full_name,
        email=user.email,
        role=user.role.name.upper(),
    )


@api_view(["GET"])
@permission_classes([AllowAny])
def me(request):
    return me_response(request, request.user)


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([LoginRate])
def login(request):
    SessionAuthentication().enforce_csrf(request)
    email = str(request.data.get("email", "")).strip()
    password = str(request.data.get("password", ""))
    user = (
        User.objects.select_related("role")
        .filter(email__iexact=email, is_active=True)
        .first()
    )
    if not user:
        make_password(password)
    if not user or not check_password(password, user.password_hash):
        return Response({"detail": "Email hoặc mật khẩu không đúng."}, status=400)
    request.session.flush()
    request.session.update({"account": str(user.pk), "stamp": stamp(user)})
    request.session.set_expiry(1209600 if request.data.get("remember") is True else 0)
    rotate_token(request)
    AuditLog.objects.create(
        user=user, action="LOGIN", resource_type="User", resource_id=user.pk
    )
    return me_response(request, user)


def me_response(request, user):
    return Response({"user": profile(user), "csrf": get_token(request)})


@api_view(["POST"])
def logout(request):
    request.session.flush()
    rotate_token(request)
    return me_response(request, AnonymousUser())


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([LoginRate])
def reset(request):
    from django.conf import settings
    from django.core import signing
    from django.core.mail import send_mail
    from django.core.exceptions import ValidationError
    from django.contrib.auth.password_validation import validate_password
    from django.utils.crypto import constant_time_compare
    from django.db import transaction

    SessionAuthentication().enforce_csrf(request)
    token = request.data.get("token")
    if not token:
        user = User.objects.filter(
            email__iexact=str(request.data.get("email", "")).strip(), is_active=True
        ).first()
        if user:
            token = signing.dumps([str(user.pk), user.email, stamp(user)], salt="reset")
            link = f"{settings.FRONTEND_URL}/forgot-password?token={token}"
            send_mail(
                "Đặt lại mật khẩu EduSpace",
                f"Liên kết có hiệu lực 15 phút: {link}",
                settings.DEFAULT_FROM_EMAIL,
                [user.email],
                fail_silently=True,
            )
        return Response(
            {"detail": "Nếu tài khoản tồn tại, hãy kiểm tra email để đặt lại mật khẩu."}
        )
    invalid = Response({"detail": "Liên kết không hợp lệ hoặc đã hết hạn."}, status=400)
    try:
        pk, email, value = signing.loads(str(token), salt="reset", max_age=900)
    except signing.BadSignature:
        return invalid
    with transaction.atomic():
        user = (
            User.objects.select_for_update()
            .filter(pk=pk, email=email, is_active=True)
            .first()
        )
        if not user or not constant_time_compare(value, stamp(user)):
            return invalid
        password = str(request.data.get("password") or "")
        try:
            validate_password(password)
        except ValidationError as error:
            return Response({"detail": error.messages[0]}, status=400)
        user.password_hash = make_password(password)
        user.save()
        AuditLog.objects.create(
            user=user,
            action="RESET_PASSWORD",
            resource_type="User",
            resource_id=user.pk,
        )
    return Response({"detail": "Đã cập nhật mật khẩu. Bạn có thể đăng nhập."})
