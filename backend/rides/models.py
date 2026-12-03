
from django.db import models
from django.conf import settings
from organizations.models import Organization


class Ride(models.Model):

    VEHICLE_CHOICES = [
        ("car", "Car"),
        ("bike", "Bike"),
    ]

    RIDE_VISIBILITY_CHOICES = [
        ("public", "Public"),
        ("organization", "Organization Only"),
    ]

    driver = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="offered_rides"
    )

    ride_visibility = models.CharField(
        max_length=20,
        choices=RIDE_VISIBILITY_CHOICES,
        default="public"
    )

    organization = models.ForeignKey(
        Organization,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="rides"
    )

    vehicle_type = models.CharField(
        max_length=10,
        choices=VEHICLE_CHOICES,
        default="car"
    )

    pickup_location = models.CharField(max_length=255)
    destination = models.CharField(max_length=255)

    pickup_latitude = models.FloatField(null=True, blank=True)
    pickup_longitude = models.FloatField(null=True, blank=True)

    destination_latitude = models.FloatField(null=True, blank=True)
    destination_longitude = models.FloatField(null=True, blank=True)

    ride_date = models.DateField()
    departure_time = models.TimeField()
    available_seats = models.PositiveIntegerField()

    total_trip_cost = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    description = models.TextField(blank=True, null=True)

    is_recurring = models.BooleanField(default=False)
    recurring_days = models.JSONField(default=list, blank=True)
    recurring_until = models.DateField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.pickup_location} to {self.destination}"

class RideLocation(models.Model):

    ride = models.OneToOneField(
        Ride,
        on_delete=models.CASCADE,
        related_name="live_location"
    )

    latitude = models.FloatField()
    longitude = models.FloatField()

    is_active = models.BooleanField(default=False)

    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Live location for Ride #{self.ride.id}"


