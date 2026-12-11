
from django.conf import settings
from django.contrib.auth import get_user_model
from rest_framework.authentication import BaseAuthentication
from rest_framework.permissions import BasePermission


class DevelopmentUserAuthentication(BaseAuthentication):
    """Authenticate API requests as the configured demo user in DEBUG mode."""

    def authenticate(self, request):
        if not settings.DEBUG:
            return None

        if request.META.get("HTTP_AUTHORIZATION"):
            return None

        email = getattr(settings, "DEVELOPMENT_USER_EMAIL", None)
        if not email:
            return None

        User = get_user_model()
        try:
            user = User.objects.get(email=email, is_active=True)
        except User.DoesNotExist:
            return None

        return user, None


class DevelopmentUserPermission(BasePermission):
    """
    Temporary development-only permission.
    Requires the configured demo user in DEBUG mode.
    """

    def has_permission(self, request, view):
        if not settings.DEBUG:
            return bool(request.user and request.user.is_authenticated)

        if request.META.get("HTTP_AUTHORIZATION"):
            return bool(request.user and request.user.is_authenticated)

        email = getattr(settings, "DEVELOPMENT_USER_EMAIL", None)
        user = request.user
        return bool(
            email
            and user
            and user.is_authenticated
            and getattr(user, "email", None) == email
        )
