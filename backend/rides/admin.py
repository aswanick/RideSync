from django.contrib import admin
from .models import Ride


@admin.register(Ride)
class RideAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "driver",
        "pickup_location",
        "destination",
        "ride_date",
        "departure_time",
        "available_seats",
        "total_trip_cost",
        "is_recurring",
        "created_at",
    )

    list_filter = (
        "ride_date",
        "is_recurring",
    )

    search_fields = (
        "driver__username",
        "pickup_location",
        "destination",
    )

    ordering = ("-created_at",)