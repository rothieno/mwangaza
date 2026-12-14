from django.db.models import Count
from rest_framework import generics, permissions, status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import YouthProfile, YouthDocument
from .serializers import RegisterSerializer, YouthProfileSerializer, YouthDocumentSerializer


class MwangazaTokenObtainPairSerializer(TokenObtainPairSerializer):
    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['role'] = user.role
        token['is_staff'] = user.is_staff
        return token

    def validate(self, attrs):
        data = super().validate(attrs)
        data['role'] = self.user.role
        data['is_staff'] = self.user.is_staff
        data['email'] = self.user.email
        return data


class MwangazaTokenObtainPairView(TokenObtainPairView):
    serializer_class = MwangazaTokenObtainPairSerializer


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


class YouthProfileView(generics.RetrieveUpdateAPIView):
    serializer_class = YouthProfileSerializer
    permission_classes = [IsAuthenticated]

    def get_object(self):
        profile, created = YouthProfile.objects.get_or_create(
            user=self.request.user
        )
        return profile



class YouthDocumentListCreateView(generics.ListCreateAPIView):
    serializer_class = YouthDocumentSerializer
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def get_queryset(self):
        return YouthDocument.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        if self.request.user.role != 'youth':
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied('Only youth accounts can upload profile documents.')
        serializer.save(user=self.request.user)


class YouthDocumentDeleteView(generics.DestroyAPIView):
    serializer_class = YouthDocumentSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return YouthDocument.objects.filter(user=self.request.user)
