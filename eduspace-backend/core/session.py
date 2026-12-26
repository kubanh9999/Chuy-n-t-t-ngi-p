from django.utils.crypto import constant_time_compare, salted_hmac
from rest_framework.authentication import SessionAuthentication
from .models import User


def stamp(user):
    return salted_hmac("account", user.password_hash + str(user.role_id)).hexdigest()


class AccountSession(SessionAuthentication):
    def authenticate(self, request):
        session = request.session
        if not session.get("account"):
            return None
        user = (
            User.objects.select_related("role")
            .filter(pk=session["account"], is_active=True)
            .first()
        )
        if not user or not constant_time_compare(stamp(user), session.get("stamp", "")):
            session.flush()
            return None
        self.enforce_csrf(request)
        return user, None
