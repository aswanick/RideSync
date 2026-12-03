
from rest_framework import serializers
from .models import EmergencyAlert


class EmergencyAlertSerializer(serializers.ModelSerializer):

    username = serializers.CharField(
        source="user.username",
        read_only=True
    )

    ride_details = serializers.StringRelatedField(
        source="ride",
        read_only=True
    )

    class Meta:
        model = EmergencyAlert
        fields = [
            "id",
            "user",
            "username",
            "ride",
            "ride_details",
            "message",
            "status",
            "created_at",
            "resolved_at",
        ]

        read_only_fields = [
            "id",
            "user",
            "status",
            "created_at",
            "resolved_at",
        ]


from .models import EmergencyContact

class EmergencyContactSerializer(serializers.ModelSerializer):

    class Meta:
        model = EmergencyContact

        fields = [
            "id",
            "user",
            "name",
            "phone",
            "relationship",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "user",
            "created_at",
        ]

