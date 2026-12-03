
from rest_framework import serializers
from .models import Organization, OrganizationMembership


class OrganizationSerializer(serializers.ModelSerializer):

    admin = serializers.ReadOnlyField(source="admin.username")

    class Meta:
        model = Organization
        fields = [
            "id",
            "name",
            "organization_type",
            "address",
            "email",
            "phone",
            "admin",
            "is_verified",
            "created_at",
        ]
        read_only_fields = ["id", "admin", "is_verified", "created_at"]


class OrganizationMembershipSerializer(serializers.ModelSerializer):

    user = serializers.ReadOnlyField(source="user.username")
    organization_name = serializers.ReadOnlyField(source="organization.name")

    class Meta:
        model = OrganizationMembership
        fields = [
            "id",
            "organization",
            "organization_name",
            "user",
            "status",
            "joined_at",
        ]
        read_only_fields = [
            "id",
            "user",
            "status",
            "joined_at",
        ]
