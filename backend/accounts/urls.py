from django.urls import path
from .views import RegisterView, YouthProfileView, YouthDocumentListCreateView, YouthDocumentDeleteView
from .admin_views import AdminOverviewView

urlpatterns = [
    path('register/', RegisterView.as_view(), 
         name='register'),
    path('profile/', YouthProfileView.as_view(),
          name='youth-profile'),
    path('documents/', YouthDocumentListCreateView.as_view(), name='youth-documents'),
    path('documents/<int:pk>/', YouthDocumentDeleteView.as_view(), name='youth-document-delete'),
    path('admin/overview/', AdminOverviewView.as_view(), name='admin-overview'),
]