"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from rest_framework_simplejwt.views import TokenRefreshView
from accounts.views import MwangazaTokenObtainPairView
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static


urlpatterns = [
    path('admin/', admin.site.urls),

    # user registration URLs
    path('api/accounts/', include('accounts.urls')),

    # JWT authentication URLs
    path('api/token/',MwangazaTokenObtainPairView.as_view(), 
         name='token_obtain_pair'),
    path('api/token/refresh/', TokenRefreshView.as_view(),
          name='token_refresh'),

    path('api/applications/', include('applications.urls')),
    path('api/opportunities/', include('opportunities.urls')),
    path('api/organizations/', include('organizations.urls')),

    path('api/payments/', include('payments.urls')),
    path('api/notifications/', include('notifications.urls')),
    path('api/zuka/', include('zuka.urls')),
    
    ]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
