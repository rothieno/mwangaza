from django.db.models import Q
from rest_framework import generics
from rest_framework.permissions import (
    IsAuthenticatedOrReadOnly,
    BasePermission,
)

from accounts.permissions.development import DevelopmentUserPermission

from .models import Opportunity
from .serializers import OpportunitySerializer


class IsOpportunityPublisherOrReadOnly(BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in ['GET', 'HEAD', 'OPTIONS']:
            return True

        if request.user.is_staff:
            return True

        if obj.publisher_user == request.user:
            return True

        if obj.organization:
            return obj.organization.memberships.filter(
                user=request.user,
                status='active',
                role__in=['owner', 'editor', 'publisher']
            ).exists()

        return False


class OpportunityListCreateView(generics.ListCreateAPIView):
    serializer_class = OpportunitySerializer
    permission_classes = [IsAuthenticatedOrReadOnly]

    def get_queryset(self):
        queryset = Opportunity.objects.filter(status='approved')

        category = self.request.query_params.get('category')
        county = self.request.query_params.get('county')
        remote = self.request.query_params.get('remote')
        search = self.request.query_params.get('search')

        if category:
            queryset = queryset.filter(category=category)

        if county:
            queryset = queryset.filter(county__icontains=county)

        if remote == 'true':
            queryset = queryset.filter(is_remote=True)
        elif remote == 'false':
            queryset = queryset.filter(is_remote=False)

        if search:
            queryset = queryset.filter(
                Q(title__icontains=search) |
                Q(description__icontains=search) |
                Q(eligibility__icontains=search)
            )

        return queryset


class OpportunityDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = OpportunitySerializer
    permission_classes = [
        IsAuthenticatedOrReadOnly,
        IsOpportunityPublisherOrReadOnly,
    ]

    def get_queryset(self):
        if not self.request.user.is_authenticated:
            return Opportunity.objects.filter(status='approved')

        return Opportunity.objects.filter(
            Q(status='approved') |
            Q(publisher_user=self.request.user) |
            Q(
                organization__memberships__user=self.request.user,
                organization__memberships__status='active'
            )
        ).distinct()
    
class MyOpportunitiesView(generics.ListAPIView):
    serializer_class = OpportunitySerializer
    permission_classes = [DevelopmentUserPermission]

    def get_queryset(self):
        user = self.request.user

        return Opportunity.objects.filter(
            Q(publisher_user=user) |
            Q(
                organization__memberships__user=user,
                organization__memberships__status='active',
                organization__memberships__role__in=[
                    'owner', 'editor', 'publisher'
                ]
            )
        ).distinct()
