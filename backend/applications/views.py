
from django.db.models import Q

from rest_framework import generics
from rest_framework.permissions import BasePermission

from accounts.permissions.development import DevelopmentUserPermission

from .models import Application, SavedOpportunity
from .serializers import (
    ApplicationSerializer,
    SavedOpportunitySerializer,
    ApplicationStatusSerializer,
)


class IsOpportunityPublisher(BasePermission):
    """Only the opportunity's authorized publisher can manage its applications."""

    def has_object_permission(self, request, view, obj):
        if request.user.is_staff:
            return True

        opportunity = obj.opportunity

        if opportunity.publisher_user == request.user:
            return True

        if opportunity.organization:
            return opportunity.organization.memberships.filter(
                user=request.user,
                status='active',
                role__in=['owner', 'editor', 'publisher']
            ).exists()

        return False


class ApplicationListCreateView(generics.ListCreateAPIView):
    serializer_class = ApplicationSerializer
    permission_classes = [DevelopmentUserPermission]

    def get_queryset(self):
        return Application.objects.filter(
            applicant=self.request.user
        )

    def perform_create(self, serializer):
        serializer.save(applicant=self.request.user)


class PublisherApplicationsView(generics.ListAPIView):
    serializer_class = ApplicationSerializer
    permission_classes = [DevelopmentUserPermission]

    def get_queryset(self):
        user = self.request.user

        if user.is_staff:
            return Application.objects.all()

        return Application.objects.filter(
            Q(opportunity__publisher_user=user) |
            Q(
                opportunity__organization__memberships__user=user,
                opportunity__organization__memberships__status='active',
                opportunity__organization__memberships__role__in=[
                    'owner', 'editor', 'publisher'
                ]
            )
        ).distinct()


class ApplicationStatusUpdateView(generics.UpdateAPIView):
    serializer_class = ApplicationStatusSerializer
    permission_classes = [
        DevelopmentUserPermission,
        IsOpportunityPublisher
    ]

    def get_queryset(self):
        user = self.request.user

        if user.is_staff:
            return Application.objects.all()

        return Application.objects.filter(
            Q(opportunity__publisher_user=user) |
            Q(
                opportunity__organization__memberships__user=user,
                opportunity__organization__memberships__status='active',
                opportunity__organization__memberships__role__in=[
                    'owner', 'editor', 'publisher'
                ]
            )
        ).distinct()


class SavedOpportunityListCreateView(generics.ListCreateAPIView):
    serializer_class = SavedOpportunitySerializer
    permission_classes = [DevelopmentUserPermission]

    def get_queryset(self):
        return SavedOpportunity.objects.filter(
            user=self.request.user
        )

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class SavedOpportunityDeleteView(generics.DestroyAPIView):
    serializer_class = SavedOpportunitySerializer
    permission_classes = [DevelopmentUserPermission]

    def get_queryset(self):
        return SavedOpportunity.objects.filter(
            user=self.request.user
        )


