from django.db.models import Q

from rest_framework import generics
from rest_framework.permissions import BasePermission, IsAuthenticated

from .models import Application, SavedOpportunity
from .serializers import (
    ApplicationSerializer,
    PublisherApplicationSerializer,
    SavedOpportunitySerializer,
    ApplicationStatusSerializer,
)


class IsOpportunityPublisher(BasePermission):
    """Only the opportunity's authorized publisher can manage its applications."""

    def has_object_permission(self, request, view, obj):
        if request.user.is_staff:
            return True

        # A publisher must never review or change the status of their own
        # application, even when they also own the opportunity.
        if obj.applicant_id == request.user.pk:
            return False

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
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Application.objects.filter(
            applicant=self.request.user
        )

    def perform_create(self, serializer):
        serializer.save(applicant=self.request.user)


class PublisherApplicationsView(generics.ListAPIView):
    serializer_class = PublisherApplicationSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        if user.is_staff:
            return Application.objects.select_related(
                'applicant', 'opportunity'
            ).all()

        return Application.objects.select_related(
            'applicant', 'opportunity'
        ).filter(
            Q(opportunity__publisher_user=user) |
            Q(
                opportunity__organization__memberships__user=user,
                opportunity__organization__memberships__status='active',
                opportunity__organization__memberships__role__in=[
                    'owner', 'editor', 'publisher'
                ]
            )
        ).exclude(
            applicant=user
        ).distinct()


class ApplicationStatusUpdateView(generics.UpdateAPIView):
    serializer_class = ApplicationStatusSerializer
    permission_classes = [
        IsAuthenticated,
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
        ).exclude(
            applicant=user
        ).distinct()


class SavedOpportunityListCreateView(generics.ListCreateAPIView):
    serializer_class = SavedOpportunitySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return SavedOpportunity.objects.filter(
            user=self.request.user
        )

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


class SavedOpportunityDeleteView(generics.DestroyAPIView):
    serializer_class = SavedOpportunitySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return SavedOpportunity.objects.filter(
            user=self.request.user
        )
