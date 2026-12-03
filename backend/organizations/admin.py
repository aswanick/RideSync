from django.contrib import admin
from .models import Organization, OrganizationMembership


@admin.register(Organization)
class OrganizationAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "name",
        "organization_type",
        "email",
        "phone",
        "admin",
        "is_verified",
        "created_at",
    )

    list_filter = (
        "organization_type",
        "is_verified",
        "created_at",
    )

    search_fields = (
        "name",
        "email",
        "admin__username",
    )

    ordering = ("-created_at",)

    actions = ["verify_organizations", "unverify_organizations"]

    @admin.action(description="Approve selected organizations")
    def verify_organizations(self, request, queryset):
        queryset.update(is_verified=True)

    @admin.action(description="Reject selected organizations")
    def unverify_organizations(self, request, queryset):
        queryset.update(is_verified=False)


@admin.register(OrganizationMembership)
class OrganizationMembershipAdmin(admin.ModelAdmin):

    list_display = (
        "id",
        "organization",
        "user",
        "status",
        "joined_at",
    )

    list_filter = (
        "status",
        "organization",
    )

    search_fields = (
        "organization__name",
        "user__username",
    )

    ordering = ("-joined_at",)