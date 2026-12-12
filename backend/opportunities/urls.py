from django.urls import path
from .views import (
    MyOpportunitiesView,
    OpportunityListCreateView,
    OpportunityDetailView,
    RelatedOpportunitiesView,
    OpportunityModerationView,
    OpportunityModerationListView,
    OpportunityCloseView,
)

urlpatterns = [
    path('', OpportunityListCreateView.as_view(), 
         name='opportunity-list'),
    path('my/', MyOpportunitiesView.as_view(), 
               name='my-opportunities'),
    path('<int:pk>/', OpportunityDetailView.as_view(),
          name='opportunity-detail'),
    path('<int:pk>/related/', RelatedOpportunitiesView.as_view(),
         name='related-opportunities'),
    path('<int:pk>/moderate/', OpportunityModerationView.as_view(),
         name='opportunity-moderate'),
    path('admin/moderation/', OpportunityModerationListView.as_view(),
         name='opportunity-moderation-list'),
    path('<int:pk>/close/', OpportunityCloseView.as_view(),
         name='opportunity-close'),
]