from django.shortcuts import render

# Create your views here.

from rest_framework import generics, permissions
from rest_framework.exceptions import ValidationError

from .models import EmergencyAlert
from .serializers import EmergencyAlertSerializer
from rides.models import Ride

from .models import EmergencyAlert, EmergencyContact
from .serializers import EmergencyAlertSerializer, EmergencyContactSerializer


class CreateEmergencyAlertView(generics.CreateAPIView):

    serializer_class = EmergencyAlertSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):

        ride_id = self.request.data.get("ride")

        ride = None

        if ride_id:
            try:
                ride = Ride.objects.get(id=ride_id)
            except Ride.DoesNotExist:
                raise ValidationError({
                    "ride": "Ride not found."
                })

        serializer.save(
            user=self.request.user,
            ride=ride
        )


class MyEmergencyAlertsView(generics.ListAPIView):

    serializer_class = EmergencyAlertSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):

        return EmergencyAlert.objects.filter(
            user=self.request.user
        ).order_by("-created_at")


# Add and view emergency contacts
class EmergencyContactListCreateView(generics.ListCreateAPIView):

    serializer_class = EmergencyContactSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return EmergencyContact.objects.filter(
            user=self.request.user
        ).order_by("-created_at")

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


# Delete emergency contact
class EmergencyContactDeleteView(generics.DestroyAPIView):

    serializer_class = EmergencyContactSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return EmergencyContact.objects.filter(
            user=self.request.user
        )
