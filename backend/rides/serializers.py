
from rest_framework import serializers
from .models import Ride


class RideSerializer(serializers.ModelSerializer):

    organization_name = serializers.CharField(
        source="organization.name",
        read_only=True
    )

    class Meta:
        model = Ride
        fields = "__all__"

        read_only_fields = [
            "id",
            "driver",
            "created_at",
            "updated_at"
        ]


