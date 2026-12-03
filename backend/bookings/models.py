from django.db import models

# Booking models will be added here.

from django.db import models
from django.conf import settings
from rides.models import Ride


class Booking(models.Model):

    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("accepted", "Accepted"),
        ("rejected", "Rejected"),
        ("cancelled", "Cancelled"),
    ]

    passenger = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="my_bookings"
    )

    ride = models.ForeignKey(
        Ride,
        on_delete=models.CASCADE,
        related_name="bookings"
    )

    seats_booked = models.PositiveIntegerField(default=1)

    total_price = models.DecimalField(
        max_digits=10,
        decimal_places=2
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="pending"
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.passenger.username} - {self.ride}"


class ParcelBooking(models.Model):

    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("accepted", "Accepted"),
        ("picked_up", "Picked Up"),
        ("in_transit", "In Transit"),
        ("delivered", "Delivered"),
        ("rejected", "Rejected"),
        ("cancelled", "Cancelled"),
    ]

    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="sent_parcels"
    )

    delivery_driver = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="parcel_deliveries"
    )
    rejected_drivers = models.ManyToManyField(
    settings.AUTH_USER_MODEL,
    blank=True,
    related_name="rejected_parcel_requests"
    )
    matched_ride = models.ForeignKey(
    Ride,
    on_delete=models.SET_NULL,
    null=True,
    blank=True,
    related_name="parcel_bookings"
    )

    pickup_location = models.CharField(max_length=255)
    destination = models.CharField(max_length=255)

    pickup_latitude = models.FloatField(null=True, blank=True)
    pickup_longitude = models.FloatField(null=True, blank=True)
    destination_latitude = models.FloatField(null=True, blank=True)
    destination_longitude = models.FloatField(null=True, blank=True)
    preferred_delivery_date = models.DateField(null=True,blank=True)

    parcel_description = models.TextField()
    parcel_weight = models.DecimalField(
        max_digits=8,
        decimal_places=2
    )

    delivery_cost = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        null=True,
        blank=True
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="pending"
    )

    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Parcel #{self.id}: {self.pickup_location} to {self.destination}"
