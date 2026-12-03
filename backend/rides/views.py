
from datetime import timedelta, datetime
from difflib import SequenceMatcher
import time

from django.db import transaction
from django.db.models import Q

from rest_framework import generics, permissions
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Ride
from .serializers import RideSerializer
from .location_utils import get_coordinates
from .route_utils import get_road_distance

from organizations.models import OrganizationMembership


class RideListCreateView(generics.ListCreateAPIView):

    serializer_class = RideSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        return Ride.objects.filter(
        Q(ride_visibility="public") |
        Q(organization__admin=user) |
        Q(
            organization__memberships__user=user,
            organization__memberships__status="approved"
        )
        ).distinct().order_by("-created_at")

    # ORGANIZATION RIDE VALIDATION

    def validate_organization_ride(self, data):

        visibility = data.get("ride_visibility", "public")
        organization = data.get("organization")

        if visibility == "public":

            data["organization"] = None
            return data

        if visibility == "organization":

            if not organization:
                raise ValidationError({
                    "organization": "Please select an organization."
                })

            if not organization.is_verified:
                raise ValidationError({
                    "organization": "This organization is not verified."
                })

            is_admin = (
                organization.admin == self.request.user
            )

            is_approved_member = OrganizationMembership.objects.filter(
                organization=organization,
                user=self.request.user,
                status="approved"
            ).exists()

            if not (is_admin or is_approved_member):
                raise PermissionDenied(
                    "You must be an approved organization member to post this ride."
                )

            return data

        raise ValidationError({
            "ride_visibility": "Invalid ride visibility."
        })

    # CREATE RIDE

    def perform_create(self, serializer):

        if self.request.user.role != "driver":
            raise PermissionDenied(
                "Only drivers can post rides."
            )

        data = serializer.validated_data

        data = self.validate_organization_ride(data)

        pickup_lat, pickup_lon = get_coordinates(
            data["pickup_location"]
        )

        time.sleep(1)

        destination_lat, destination_lon = get_coordinates(
            data["destination"]
        )

        coordinates = {
            "pickup_latitude": pickup_lat,
            "pickup_longitude": pickup_lon,
            "destination_latitude": destination_lat,
            "destination_longitude": destination_lon,
        }

        is_recurring = data.get("is_recurring", False)

        # NORMAL RIDE

        if not is_recurring:

            serializer.save(
                driver=self.request.user,
                **coordinates
            )

            return

        # RECURRING RIDE

        recurring_days = data.get("recurring_days", [])
        recurring_until = data.get("recurring_until")
        start_date = data.get("ride_date")

        valid_days = [
            "monday",
            "tuesday",
            "wednesday",
            "thursday",
            "friday",
            "saturday",
            "sunday"
        ]

        selected_days = [
            day.lower()
            for day in recurring_days
            if isinstance(day, str)
        ]

        if not selected_days or any(
            day not in valid_days for day in selected_days
        ):
            raise ValidationError({
                "recurring_days": "Select valid recurring days."
            })

        if not recurring_until:
            raise ValidationError({
                "recurring_until": "Please select an end date."
            })

        if recurring_until < start_date:
            raise ValidationError({
                "recurring_until": "End date cannot be before ride date."
            })

        created_rides = []

        with transaction.atomic():

            current_date = start_date

            while current_date <= recurring_until:

                day_name = current_date.strftime("%A").lower()

                if day_name in selected_days:

                    ride_data = dict(data)

                    ride_data["ride_date"] = current_date
                    ride_data.update(coordinates)

                    ride = Ride.objects.create(
                        driver=self.request.user,
                        **ride_data
                    )

                    created_rides.append(ride)

                current_date += timedelta(days=1)

        if not created_rides:
            raise ValidationError({
                "recurring_days": "No matching ride dates found."
            })

        serializer.instance = created_rides[0]


# DRIVER RIDE LIST

class DriverRideListView(generics.ListAPIView):

    serializer_class = RideSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):

        return Ride.objects.filter(
            driver=self.request.user
        ).order_by("-created_at")


# AI SMART RIDE RECOMMENDATION API

class RideMatchingView(APIView):

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):

        if request.user.role != "passenger":
            raise PermissionDenied(
                "Only passengers can search for rides."
            )

        pickup = request.query_params.get("pickup")
        destination = request.query_params.get("destination")
        ride_date = request.query_params.get("ride_date")
        seats = request.query_params.get("seats")
        preferred_time = request.query_params.get("preferred_time")
        vehicle_type = request.query_params.get("vehicle_type", "car")

        if not all([pickup, destination, ride_date, seats]):
            return Response({
                "error": "Please provide pickup, destination, ride_date and seats."
            }, status=400)

        try:
            seats = int(seats)

            if seats <= 0:
                raise ValueError

        except (ValueError, TypeError):
            return Response({
                "error": "Seats must be a positive number."
            }, status=400)

        if vehicle_type not in ["car", "bike"]:
            return Response({
                "error": "Vehicle type must be car or bike."
            }, status=400)

        passenger_time = None

        if preferred_time:

            try:
                passenger_time = datetime.strptime(
                    preferred_time, "%H:%M"
                ).time()

            except ValueError:
                return Response({
                    "error": "Preferred time must use HH:MM format."
                }, status=400)

        rides = Ride.objects.filter(
            ride_date=ride_date,
            available_seats__gte=seats,
            vehicle_type=vehicle_type
        ).filter(
        Q(ride_visibility="public") |
        Q(organization__admin=request.user) |
        Q(
        organization__memberships__user=request.user,
        organization__memberships__status="approved"
        )
        ).exclude(
        driver=request.user
        ).distinct()

        passenger_pickup_lat = None
        passenger_pickup_lon = None
        passenger_destination_lat = None
        passenger_destination_lon = None

        if vehicle_type == "car":

            passenger_pickup_lat, passenger_pickup_lon = (
                get_coordinates(pickup)
            )

            time.sleep(1)

            passenger_destination_lat, passenger_destination_lon = (
                get_coordinates(destination)
            )

        ride_list = list(rides)

        if not ride_list:
            return Response([])

        fares = [
            float(ride.total_trip_cost)
            for ride in ride_list
        ]

        minimum_fare = min(fares)

        results = []

        for ride in ride_list:

            pickup_approach_km = None
            destination_approach_km = None

            route_score = None

            if (
                vehicle_type == "car"
                and passenger_pickup_lat is not None
                and passenger_pickup_lon is not None
                and passenger_destination_lat is not None
                and passenger_destination_lon is not None
                and ride.pickup_latitude is not None
                and ride.pickup_longitude is not None
                and ride.destination_latitude is not None
                and ride.destination_longitude is not None
            ):

                pickup_approach_km, _ = get_road_distance(
                    passenger_pickup_lat,
                    passenger_pickup_lon,
                    ride.pickup_latitude,
                    ride.pickup_longitude
                )

                destination_approach_km, _ = get_road_distance(
                    passenger_destination_lat,
                    passenger_destination_lon,
                    ride.destination_latitude,
                    ride.destination_longitude
                )

                if (
                    pickup_approach_km is not None
                    and destination_approach_km is not None
                ):

                    pickup_score = max(
                        0, 1 - pickup_approach_km / 20
                    )

                    destination_score = max(
                        0, 1 - destination_approach_km / 20
                    )

                    route_score = (
                        pickup_score + destination_score
                    ) / 2

            if route_score is None:

                pickup_score = SequenceMatcher(
                    None,
                    pickup.strip().lower(),
                    ride.pickup_location.strip().lower()
                ).ratio()

                destination_score = SequenceMatcher(
                    None,
                    destination.strip().lower(),
                    ride.destination.strip().lower()
                ).ratio()

                route_score = (
                    pickup_score + destination_score
                ) / 2

            time_score = None

            if passenger_time is not None:

                ride_minutes = (
                    ride.departure_time.hour * 60
                    + ride.departure_time.minute
                )

                passenger_minutes = (
                    passenger_time.hour * 60
                    + passenger_time.minute
                )

                difference = abs(
                    ride_minutes - passenger_minutes
                )

                difference = min(
                    difference, 1440 - difference
                )

                time_score = max(
                    0, 1 - difference / 120
                )

            ride_fare = float(ride.total_trip_cost)

            if ride_fare <= 0:
                fare_score = 1

            else:
                fare_score = min(
                    1, minimum_fare / ride_fare
                )

            if passenger_time is not None:

                score = (
                    route_score * 0.60
                    + time_score * 0.30
                    + fare_score * 0.10
                )

            else:

                score = (
                    route_score * 0.85
                    + fare_score * 0.15
                )

            results.append({
                "ride": ride,
                "recommendation_score": round(score * 100, 2),
                "pickup_approach_km": pickup_approach_km,
                "destination_approach_km": destination_approach_km,
            })

        results.sort(
            key=lambda item: item["recommendation_score"],
            reverse=True
        )

        recommended_rides = [
            item["ride"] for item in results
        ]

        serializer = RideSerializer(
            recommended_rides,
            many=True
        )

        response_data = serializer.data

        for index, item in enumerate(results):

            response_data[index]["recommendation_score"] = (
                item["recommendation_score"]
            )

            response_data[index]["pickup_approach_km"] = (
                item["pickup_approach_km"]
            )

            response_data[index]["destination_approach_km"] = (
                item["destination_approach_km"]
            )

        return Response(response_data)

