from django.urls import path

from .views import (
    AuthorizedOrganizationListView,
    IndividualPublisherProfileView,
    OrganizationDetailView,
    OrganizationMembershipListCreateView,
    OrganizationMembershipDetailView,
    OrganizationRegisterView,
    OrganizationVerificationView,
    OrganizationVerificationListView,
    IndividualPublisherVerificationListView,
    IndividualPublisherVerificationView,
)

urlpatterns = [
    path('register/', OrganizationRegisterView.as_view(), name='organization-register'),
    path('', AuthorizedOrganizationListView.as_view(), name='organization-list'),
    path('<int:pk>/', OrganizationDetailView.as_view(), name='organization-detail'),
    path('publisher/profile/', IndividualPublisherProfileView.as_view(), name='publisher-profile'),
    path('memberships/', OrganizationMembershipListCreateView.as_view(), name='organization-memberships'),
    path('memberships/<int:pk>/', OrganizationMembershipDetailView.as_view(), name='organization-membership-detail'),
    path('<int:pk>/verify/', OrganizationVerificationView.as_view(), name='organization-verify'),
    path('admin/organizations/', OrganizationVerificationListView.as_view(), name='organization-verification-list'),
    path('admin/individuals/', IndividualPublisherVerificationListView.as_view(), name='individual-verification-list'),
    path('admin/individuals/<int:pk>/verify/', IndividualPublisherVerificationView.as_view(), name='individual-verification'),
]
