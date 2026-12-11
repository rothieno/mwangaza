from rest_framework import generics
from rest_framework.permissions import AllowAny

from .permissions.development import DevelopmentUserPermission

from .models import YouthProfile
from .serializers import RegisterSerializer, YouthProfileSerializer


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


class YouthProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = YouthProfileSerializer
    permission_classes = [DevelopmentUserPermission]

    def get_object(self):
        profile, created = YouthProfile.objects.get_or_create(
            user=self.request.user
        )
        return profile
