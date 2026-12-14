
from django.urls import path

from .views import (
    ApplicationListCreateView,
    PublisherApplicationsView,
    ApplicationStatusUpdateView,
    SavedOpportunityListCreateView,
    SavedOpportunityDeleteView,
    AdminEligibilityApplicationsView,
    AdminEligibilityReviewUpdateView,
)

urlpatterns = [
    # Young people's applications
    path('applications/', ApplicationListCreateView.as_view(), name='applications'),

    path('admin-eligibility/', AdminEligibilityApplicationsView.as_view(), name='admin-eligibility-applications'),
    path('<int:pk>/eligibility-review/', AdminEligibilityReviewUpdateView.as_view(), name='admin-eligibility-review'),

    # Publisher application management
    path('publisher/', PublisherApplicationsView.as_view(), name='publisher-applications'),
    path('<int:pk>/status/', ApplicationStatusUpdateView.as_view(), name='application-status-update'),

    # Saved opportunities
    path('saved/', SavedOpportunityListCreateView.as_view(), name='saved-opportunities'),
    path('saved/<int:pk>/', SavedOpportunityDeleteView.as_view(), name='delete-saved-opportunity'),
]
