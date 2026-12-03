from django.urls import path
from .views import RegisterView, LoginView,DriverVerificationView

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', LoginView.as_view(), name='login'),
    path('driver-verification/',DriverVerificationView.as_view(),name='driver-verification'),
    
]
