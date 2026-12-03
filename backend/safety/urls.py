
from django.urls import path

from .views import (CreateEmergencyAlertView,MyEmergencyAlertsView,EmergencyContactListCreateView,
    EmergencyContactDeleteView)


urlpatterns = [
path("sos/",CreateEmergencyAlertView.as_view(),name="create-sos"),
path("my-alerts/",MyEmergencyAlertsView.as_view(),name="my-emergency-alerts"),
path("contacts/",EmergencyContactListCreateView.as_view(),name="emergency-contact-list-create"),
path("contacts/<int:pk>/",EmergencyContactDeleteView.as_view(),name="emergency-contact-delete"),
    
]
