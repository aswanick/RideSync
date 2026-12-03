from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, permissions
from rest_framework.exceptions import PermissionDenied

from rides.models import Ride, RideLocation
from bookings.models import Booking


class StartRideTrackingView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, ride_id):
        ride = Ride.objects.filter(
            id=ride_id,
            driver=request.user
        ).first()

        if not ride:
            raise PermissionDenied("You are not the driver of this ride.")

        accepted_bookings = Booking.objects.filter(
            ride=ride,
            status="accepted"
        ).exists()

        if not accepted_bookings:
            return Response(
                {"error": "Tracking can start only after a booking is accepted."},
                status=status.HTTP_400_BAD_REQUEST
            )

        location, created = RideLocation.objects.get_or_create(
            ride=ride,
            defaults={
                "latitude": 0,
                "longitude": 0,
                "is_active": True
            }
        )

        location.is_active = True
        location.save()

        return Response({"message": "Ride tracking started."})


class UpdateRideLocationView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, ride_id):
        ride = Ride.objects.filter(
            id=ride_id,
            driver=request.user
        ).first()

        if not ride:
            raise PermissionDenied("You are not the driver of this ride.")

        if not Booking.objects.filter(
            ride=ride,
            status="accepted"
        ).exists():
            return Response(
                {"error": "No accepted bookings for this ride."},
                status=status.HTTP_403_FORBIDDEN
            )

        location = RideLocation.objects.filter(
            ride=ride,
            is_active=True
        ).first()

        if not location:
            return Response(
                {"error": "Tracking is not active."},
                status=status.HTTP_400_BAD_REQUEST
            )

        latitude = request.data.get("latitude")
        longitude = request.data.get("longitude")

        if latitude is None or longitude is None:
            return Response(
                {"error": "Latitude and longitude are required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            latitude = float(latitude)
            longitude = float(longitude)
        except (TypeError, ValueError):
            return Response(
                {"error": "Invalid location coordinates."},
                status=status.HTTP_400_BAD_REQUEST
            )

        if not (-90 <= latitude <= 90 and -180 <= longitude <= 180):
            return Response(
                {"error": "Coordinates are out of range."},
                status=status.HTTP_400_BAD_REQUEST
            )

        location.latitude = latitude
        location.longitude = longitude
        location.save()

        return Response({"message": "Location updated."})


class ViewRideTrackingView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, ride_id):
        booking = Booking.objects.filter(
            ride_id=ride_id,
            passenger=request.user,
            status="accepted"
        ).first()

        if not booking:
            raise PermissionDenied(
                "You need an accepted booking to view this location."
            )

        location = RideLocation.objects.filter(
            ride_id=ride_id,
            is_active=True
        ).first()

        if not location:
            return Response(
                {"message": "Driver has not started tracking yet."},
                status=status.HTTP_404_NOT_FOUND
            )

        return Response({
            "latitude": location.latitude,
            "longitude": location.longitude,
            "updated_at": location.updated_at
        })


class StopRideTrackingView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, ride_id):
        ride = Ride.objects.filter(
            id=ride_id,
            driver=request.user
        ).first()

        if not ride:
            raise PermissionDenied("You are not the driver of this ride.")

        location = RideLocation.objects.filter(
            ride=ride,
            is_active=True
        ).first()

        if not location:
            return Response(
                {"message": "Tracking is already stopped."}
            )

        location.is_active = False
        location.save()

        return Response({"message": "Ride tracking stopped."})