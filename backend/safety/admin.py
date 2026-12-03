from django.contrib import admin
from .models import EmergencyAlert, EmergencyContact


@admin.register(EmergencyAlert)
class EmergencyAlertAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "user",
        "ride",
        "status",
        "created_at",
        "resolved_at",
    )

    list_filter = (
        "status",
        "created_at",
    )

    search_fields = (
        "user__username",
        "message",
    )

    ordering = ("-created_at",)


@admin.register(EmergencyContact)
class EmergencyContactAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "user",
        "name",
        "phone",
        "relationship",
        "created_at",
    )

    search_fields = (
        "user__username",
        "name",
        "phone",
    )

    ordering = ("-created_at",)
