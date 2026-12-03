
from rest_framework import serializers
from .models import Booking, ParcelBooking


class BookingSerializer(serializers.ModelSerializer):

    passenger_name = serializers.CharField(
        source="passenger.username",
        read_only=True
    )

    ride_details = serializers.StringRelatedField(
        source="ride",
        read_only=True
    )

    total_trip_cost = serializers.DecimalField(
        source="ride.total_trip_cost",
        max_digits=10,
        decimal_places=2,
        read_only=True
    )

    class Meta:
        model = Booking
        fields = [
            "id",
            "passenger",
            "passenger_name",
            "ride",
            "ride_details",
            "seats_booked",
            "total_trip_cost",
            "total_price",
            "status",
            "created_at"
        ]

        read_only_fields = [
            "id",
            "passenger",
            "total_price",
            "status",
            "created_at"
        ]



class ParcelBookingSerializer(serializers.ModelSerializer):

    sender_name = serializers.CharField(
        source="sender.username",
        read_only=True
    )

    driver_name = serializers.CharField(
        source="delivery_driver.username",
        read_only=True
    )

    driver_vehicle_number = serializers.SerializerMethodField()
    driver_vehicle_model = serializers.SerializerMethodField()
    driver_vehicle_type = serializers.SerializerMethodField()

    def get_driver_vehicle_number(self, obj):
        if obj.delivery_driver:
            verification = getattr(obj.delivery_driver, "verification", None)
            return verification.vehicle_number if verification else None
        return None

    def get_driver_vehicle_model(self, obj):
        if obj.delivery_driver:
            verification = getattr(obj.delivery_driver, "verification", None)
            return verification.vehicle_model if verification else None
        return None

    def get_driver_vehicle_type(self, obj):
        if obj.delivery_driver:
            verification = getattr(obj.delivery_driver, "verification", None)
            return verification.vehicle_type if verification else None
        return None

    class Meta:
        model = ParcelBooking

        fields = [
            "id",
            "sender",
            "sender_name",
            "delivery_driver",
            "driver_name",
            "driver_vehicle_number",
            "driver_vehicle_model",
            "driver_vehicle_type",
            "pickup_location",
            "destination",
            "pickup_latitude",
            "pickup_longitude",
            "destination_latitude",
            "destination_longitude",
            "matched_ride",
            "preferred_delivery_date",
            "parcel_description",
            "parcel_weight",
            "delivery_cost",
            "status",
            "created_at"
        ]

        read_only_fields = [
            "id",
            "sender",
            "delivery_driver",
            "delivery_cost",
            "matched_ride",
            "status",
            "created_at"
        ]
