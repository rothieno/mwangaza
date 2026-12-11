from django.urls import path
from .views import RegisterView, YouthProfileView

urlpatterns = [
    path('register/', RegisterView.as_view(), 
         name='register'),
    path('profile/', YouthProfileView.as_view(),
          name='youth-profile'),
]