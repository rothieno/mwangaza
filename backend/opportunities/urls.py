from django.urls import path
from .views import (
    MyOpportunitiesView,
    OpportunityListCreateView,
    OpportunityDetailView,
)

urlpatterns = [
    path('', OpportunityListCreateView.as_view(), 
         name='opportunity-list'),
    path('my/', MyOpportunitiesView.as_view(), 
               name='my-opportunities'),
    path('<int:pk>/', OpportunityDetailView.as_view(),
          name='opportunity-detail'),
]