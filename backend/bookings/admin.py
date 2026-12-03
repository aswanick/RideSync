
from django.contrib import admin
from .models import Booking, ParcelBooking


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "passenger",
        "ride",
        "seats_booked",
        "total_price",
        "status",
        "created_at",
    )

    list_filter = (
        "status",
        "created_at",
    )

    search_fields = (
        "passenger__username",
        "ride__pickup_location",
        "ride__destination",
        "ride__driver__username",
    )

    ordering = ("-created_at",)


@admin.register(ParcelBooking)
class ParcelBookingAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "sender",
        "delivery_driver",
        "pickup_location",
        "destination",
        "parcel_weight",
        "delivery_cost",
        "status",
        "created_at",
    )

    list_filter = (
        "status",
        "created_at",
    )

    search_fields = (
        "sender__username",
        "delivery_driver__username",
        "pickup_location",
        "destination",
        "parcel_description",
    )

    ordering = ("-created_at",)

