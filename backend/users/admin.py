from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User, DriverVerification


@admin.register(User)
class CustomUserAdmin(UserAdmin):
    list_display = (
        "id",
        "username",
        "email",
        "role",
        "is_staff",
        "is_superuser",
    )

    list_filter = ("role", "is_staff", "is_superuser")


@admin.register(DriverVerification)
class DriverVerificationAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "driver",
        "vehicle_number",
        "vehicle_type",
        "status",
        "submitted_at",
    )

    list_filter = ("status", "vehicle_type")
    search_fields = ("driver__username", "vehicle_number")