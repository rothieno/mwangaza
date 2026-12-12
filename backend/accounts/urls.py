from django.urls import path
from .views import RegisterView, YouthProfileView
from .admin_views import AdminOverviewView

urlpatterns = [
    path('register/', RegisterView.as_view(), 
         name='register'),
    path('profile/', YouthProfileView.as_view(),
          name='youth-profile'),
    path('admin/overview/', AdminOverviewView.as_view(), name='admin-overview'),
]