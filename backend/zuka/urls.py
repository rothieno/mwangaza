from django.urls import path

from .views import ZukaChatView

urlpatterns = [
    path("chat/", ZukaChatView.as_view(), name="zuka-chat"),
]
