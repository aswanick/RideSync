from django.shortcuts import render

# Create your views here.

from django.db import transaction ,models
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.exceptions import PermissionDenied, ValidationError

from django.db.models import Q
import time
from rides.models import Ride
from organizations.models import OrganizationMembership

from .models import Booking, ParcelBooking
from .serializers import BookingSerializer, ParcelBookingSerializer
from users.models import DriverVerification
from rides.route_utils import get_road_distance
from rides.location_utils import get_coordinates


class CreateBookingView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        if request.user.role != "passenger":
            raise PermissionDenied("Only passengers can book rides.")

        ride_id = request.data.get("ride")
        seats = request.data.get("seats_booked")

        try:
            seats = int(seats)
        except (TypeError, ValueError):
            raise ValidationError({"seats_booked": "Enter a valid number."})

        if seats < 1:
            raise ValidationError({"seats_booked": "At least one seat is required."})

        with transaction.atomic():
            try:
                ride = Ride.objects.select_for_update().get(id=ride_id)
            except (Ride.DoesNotExist, TypeError, ValueError):
                raise ValidationError({"ride": "Ride not found."})

                        # Check organization-only ride access
            if ride.ride_visibility == "organization":

                if not ride.organization_id:
                    raise PermissionDenied(
                        "This organization ride is not properly configured."
                    )

                is_admin = (
                    ride.organization.admin_id == request.user.id
                )

                is_approved_member = OrganizationMembership.objects.filter(
                    organization_id=ride.organization_id,
                    user=request.user,
                    status="approved"
                ).exists()

                if not (is_admin or is_approved_member):
                    raise PermissionDenied(
                        "You are not an approved member of this organization."
                    )

            if ride.driver_id == request.user.id:
                raise ValidationError("You cannot book your own ride.")

            if ride.ride_date < __import__("datetime").date.today():
                raise ValidationError("This ride has already passed.")

            if seats > ride.available_seats:
                raise ValidationError({
                    "seats_booked": "Not enough seats available."
                })

            total_price = 0

            booking = Booking.objects.create(
                passenger=request.user,
                ride=ride,
                seats_booked=seats,
                total_price=total_price,
                status="pending"
            )

        return Response(
            BookingSerializer(booking).data,
            status=status.HTTP_201_CREATED
        )


class MyBookingsView(generics.ListAPIView):
    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Booking.objects.filter(
            passenger=self.request.user
        ).order_by("-created_at")


class DriverBookingRequestsView(generics.ListAPIView):
    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        if self.request.user.role != "driver":
            raise PermissionDenied("Only drivers can view booking requests.")

        return Booking.objects.filter(
            ride__driver=self.request.user
        ).order_by("-created_at")


class UpdateBookingStatusView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, booking_id):
        new_status = request.data.get("status")

        if new_status not in ["accepted", "rejected"]:
            raise ValidationError(
                "Status must be accepted or rejected."
            )

        with transaction.atomic():
            try:
                booking = Booking.objects.select_for_update().get(
                    id=booking_id
                )
            except Booking.DoesNotExist:
                raise ValidationError("Booking not found.")

            if booking.ride.driver_id != request.user.id:
                raise PermissionDenied(
                    "You can only manage requests for your own rides."
                )

            if booking.status != "pending":
                raise ValidationError(
                    "This booking is no longer pending."
                )

            if new_status == "accepted":

                ride = Ride.objects.select_for_update().get(
                    id=booking.ride_id
                )

                if booking.seats_booked > ride.available_seats:
                    raise ValidationError(
                        "Not enough seats available."
                    )

                # Reduce available seats
                ride.available_seats -= booking.seats_booked
                ride.save(update_fields=["available_seats"])

                # Accept booking
                booking.status = "accepted"
                booking.save(update_fields=["status"])

                # Get all accepted bookings
                accepted_bookings = list(
                    Booking.objects.filter(
                        ride=ride,
                        status="accepted"
                    )
                )

                # Count accepted seats
                accepted_seats = sum(
                    item.seats_booked
                    for item in accepted_bookings
                )

                # Calculate fare for every accepted booking
                if accepted_seats > 0:
                    for item in accepted_bookings:
                        item.total_price = (
                            ride.total_trip_cost
                            * item.seats_booked
                            / accepted_seats
                        )

                    Booking.objects.bulk_update(
                        accepted_bookings,
                        ["total_price"]
                    )

            else:
                booking.status = "rejected"
                booking.save(update_fields=["status"])

        return Response(BookingSerializer(booking).data)

class CancelBookingView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, booking_id):
        with transaction.atomic():
            try:
                booking = Booking.objects.select_for_update().get(
                    id=booking_id
                )
            except Booking.DoesNotExist:
                raise ValidationError("Booking not found.")

            if booking.passenger_id != request.user.id:
                raise PermissionDenied(
                    "You can only cancel your own bookings."
                )

            if booking.status not in ["pending", "accepted"]:
                raise ValidationError(
                    "Only pending or accepted bookings can be cancelled."
                )

            # Restore seats and recalculate fares
            if booking.status == "accepted":

                ride = Ride.objects.select_for_update().get(
                    id=booking.ride_id
                )

                ride.available_seats += booking.seats_booked
                ride.save(update_fields=["available_seats"])

                # Cancel the booking
                booking.status = "cancelled"
                booking.save(update_fields=["status"])

                # Get remaining accepted bookings
                accepted_bookings = list(
                    Booking.objects.filter(
                        ride=ride,
                        status="accepted"
                    )
                )

                # Count remaining accepted seats
                accepted_seats = sum(
                    item.seats_booked
                    for item in accepted_bookings
                )

                # Recalculate remaining passengers' fares
                if accepted_seats > 0:
                    for item in accepted_bookings:
                        item.total_price = (
                            ride.total_trip_cost
                            * item.seats_booked
                            / accepted_seats
                        )

                    Booking.objects.bulk_update(
                        accepted_bookings,
                        ["total_price"]
                    )

            else:
                booking.status = "cancelled"
                booking.save(update_fields=["status"])

        return Response(BookingSerializer(booking).data)


from decimal import Decimal


class CreateParcelBookingView(APIView):

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):

        if request.user.role != "passenger":
            raise PermissionDenied(
                "Only passengers can send parcels."
            )

        serializer = ParcelBookingSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        pickup = serializer.validated_data["pickup_location"]
        destination = serializer.validated_data["destination"]
        weight = serializer.validated_data["parcel_weight"]

        if weight <= 0:
            raise ValidationError({
                "parcel_weight": "Parcel weight must be greater than zero."
            })

        # Get coordinates
        pickup_lat, pickup_lon = get_coordinates(pickup)

        if pickup_lat is None or pickup_lon is None:
            raise ValidationError({
        "pickup_location": "Could not find this pickup location."
        })

        time.sleep(1)

        destination_lat, destination_lon = get_coordinates(destination)

        if destination_lat is None or destination_lon is None:
            raise ValidationError({
                "destination": "Could not find this destination."
            })

        # Calculate road distance
        distance, duration = get_road_distance(
            pickup_lat,
            pickup_lon,
            destination_lat,
            destination_lon
        )

        if distance is None:
            raise ValidationError(
                "Could not calculate delivery distance. Please try again."
            )

        # Sample project pricing formula
        delivery_cost = (
            Decimal("20")
            + Decimal(str(distance)) * Decimal("5")
            + weight * Decimal("10")
        ).quantize(Decimal("0.01"))

        parcel = serializer.save(
            sender=request.user,
            pickup_latitude=pickup_lat,
            pickup_longitude=pickup_lon,
            destination_latitude=destination_lat,
            destination_longitude=destination_lon,
            delivery_cost=delivery_cost
        )

        response_data = ParcelBookingSerializer(parcel).data
        response_data["distance_km"] = distance
        response_data["estimated_duration_minutes"] = duration

        return Response(
            response_data,
            status=status.HTTP_201_CREATED
        )



class ParcelDriverRecommendationView(APIView):

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, parcel_id):

        if request.user.role != "passenger":
            raise PermissionDenied(
                "Only passengers can view parcel recommendations."
            )

        try:
            parcel = ParcelBooking.objects.get(
                id=parcel_id,
                sender=request.user
            )
        except ParcelBooking.DoesNotExist:
            raise ValidationError("Parcel not found.")

        if not parcel.preferred_delivery_date:
            raise ValidationError(
                "Please provide a preferred delivery date."
            )

        print("\n========== PARCEL RECOMMENDATION DEBUG ==========")
        print("PARCEL ID:", parcel.id)
        print("PARCEL DATE:", parcel.preferred_delivery_date)
        print("PARCEL PICKUP:", parcel.pickup_location)
        print("PARCEL DESTINATION:", parcel.destination)

        # Find rides on the selected date
        rides = Ride.objects.filter(
            ride_date=parcel.preferred_delivery_date,
            available_seats__gt=0
        ).exclude(
            driver=request.user
        ).select_related("driver")

        print("TOTAL RIDES FOUND:", rides.count())

        recommendations = []

        for ride in rides:

            print("\n-----------------------------------")
            print("CHECKING RIDE:", ride.id)
            print("DRIVER ID:", ride.driver_id)
            print("RIDE VEHICLE:", ride.vehicle_type)

            # Check driver verification
            try:
                verification = ride.driver.verification

            except DriverVerification.DoesNotExist:
                print("SKIPPED: NO DRIVER VERIFICATION")
                continue

            print("VERIFICATION STATUS:", verification.status)
            print("VERIFIED VEHICLE:", verification.vehicle_type)

            # Only approved drivers
            if verification.status != "approved":
                print("SKIPPED: DRIVER NOT APPROVED")
                continue

            # Vehicle type must match
            if ride.vehicle_type != verification.vehicle_type:
                print("SKIPPED: VEHICLE TYPE MISMATCH")
                continue

            # Check saved coordinates
            if (
                ride.pickup_latitude is None
                or ride.pickup_longitude is None
                or ride.destination_latitude is None
                or ride.destination_longitude is None
            ):
                print("SKIPPED: RIDE COORDINATES MISSING")
                continue

            # Compare parcel pickup with ride pickup
            pickup_distance, _ = get_road_distance(
                parcel.pickup_latitude,
                parcel.pickup_longitude,
                ride.pickup_latitude,
                ride.pickup_longitude
            )

            print("PICKUP DISTANCE:", pickup_distance)

            time.sleep(1)

            # Compare parcel destination with ride destination
            destination_distance, _ = get_road_distance(
                parcel.destination_latitude,
                parcel.destination_longitude,
                ride.destination_latitude,
                ride.destination_longitude
            )

            print("DESTINATION DISTANCE:", destination_distance)

            if pickup_distance is None or destination_distance is None:
                print("SKIPPED: OSRM DISTANCE CALCULATION FAILED")
                continue

            # Both locations must be within 20 km
            if pickup_distance > 20 or destination_distance > 20:
                print("SKIPPED: LOCATION DISTANCE EXCEEDS 20 KM")
                continue

            # Estimate delivery cost
            estimated_cost = (
                Decimal("20")
                + Decimal(str(pickup_distance + destination_distance))
                * Decimal("5")
                + parcel.parcel_weight * Decimal("10")
            ).quantize(Decimal("0.01"))

            print("MATCH FOUND!")
            print("ESTIMATED DELIVERY COST:", estimated_cost)

            recommendations.append({
                "ride_id": ride.id,
                "driver_name": ride.driver.username,
                "vehicle_type": ride.vehicle_type,
                "pickup_location": ride.pickup_location,
                "destination": ride.destination,
                "departure_time": ride.departure_time,
                "pickup_distance_km": pickup_distance,
                "destination_distance_km": destination_distance,
                "estimated_delivery_cost": estimated_cost,
            })

        # Sort by lowest estimated cost
        recommendations.sort(
            key=lambda item: item["estimated_delivery_cost"]
        )

        print("\nTOTAL RECOMMENDATIONS:", len(recommendations))
        print("========== DEBUG COMPLETED ==========\n")

        return Response({
            "parcel_id": parcel.id,
            "total_recommendations": len(recommendations),
            "recommendations": recommendations
        })


class DriverParcelRequestsView(APIView):

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):

        if request.user.role != "driver":
            raise PermissionDenied(
                "Only drivers can view parcel delivery requests."
            )

        try:
            verification = request.user.verification
        except DriverVerification.DoesNotExist:
            raise PermissionDenied(
                "Please complete driver verification first."
            )

        if verification.status != "approved":
            raise PermissionDenied(
                "Only approved drivers can accept parcel deliveries."
            )

        if verification.vehicle_type not in ["car", "bike", "van"]:
            raise PermissionDenied("Invalid verified vehicle type.")

        # Get this driver's rides on future dates
        rides = Ride.objects.filter(
            driver=request.user,
            ride_date__gte=__import__("datetime").date.today()
        )

        matching_parcels = []

        for ride in rides:

            if ride.vehicle_type != verification.vehicle_type:
                continue

            if (
                ride.pickup_latitude is None
                or ride.pickup_longitude is None
                or ride.destination_latitude is None
                or ride.destination_longitude is None
            ):
                continue

            parcels = ParcelBooking.objects.filter(
                preferred_delivery_date=ride.ride_date,
                status="pending"
            ).exclude(
                sender=request.user
            ).exclude(
                rejected_drivers=request.user
            ).filter(
                delivery_driver__isnull=True
            )

            for parcel in parcels:

                if parcel.id in [
                    item["parcel_id"] for item in matching_parcels
                ]:
                    continue

                pickup_distance, _ = get_road_distance(
                    parcel.pickup_latitude,
                    parcel.pickup_longitude,
                    ride.pickup_latitude,
                    ride.pickup_longitude
                )

                destination_distance, _ = get_road_distance(
                    parcel.destination_latitude,
                    parcel.destination_longitude,
                    ride.destination_latitude,
                    ride.destination_longitude
                )

                if pickup_distance is None or destination_distance is None:
                    continue

                if pickup_distance > 20 or destination_distance > 20:
                    continue

                estimated_cost = (
                    Decimal("20")
                    + Decimal(str(pickup_distance + destination_distance))
                    * Decimal("5")
                    + parcel.parcel_weight * Decimal("10")
                ).quantize(Decimal("0.01"))

                matching_parcels.append({
                    "parcel_id": parcel.id,
                    "sender_name": parcel.sender.username,
                    "pickup_location": parcel.pickup_location,
                    "destination": parcel.destination,
                    "parcel_description": parcel.parcel_description,
                    "parcel_weight": parcel.parcel_weight,
                    "preferred_delivery_date": parcel.preferred_delivery_date,
                    "ride_id": ride.id,
                    "ride_pickup": ride.pickup_location,
                    "ride_destination": ride.destination,
                    "departure_time": ride.departure_time,
                    "pickup_distance_km": pickup_distance,
                    "destination_distance_km": destination_distance,
                    "estimated_delivery_cost": estimated_cost,
                })

        matching_parcels.sort(
            key=lambda item: item["estimated_delivery_cost"]
        )

        return Response({
            "total_requests": len(matching_parcels),
            "parcel_requests": matching_parcels
        })



class UpdateParcelRequestStatusView(APIView):

    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, parcel_id):

        if request.user.role != "driver":
            raise PermissionDenied(
                "Only drivers can manage parcel requests."
            )

        new_status = request.data.get("status")

        allowed_statuses = [
            "accepted",
            "rejected",
            "picked_up",
            "in_transit",
            "delivered"
        ]

        if new_status not in allowed_statuses:
            raise ValidationError(
                {"status": "Invalid parcel status."}
            )

        try:
            verification = request.user.verification
        except DriverVerification.DoesNotExist:
            raise PermissionDenied("Driver verification required.")

        if verification.status != "approved":
            raise PermissionDenied(
                "Your driver verification is not approved."
            )

        with transaction.atomic():

            try:
                parcel = ParcelBooking.objects.select_for_update().get(
                    id=parcel_id
                )
            except ParcelBooking.DoesNotExist:
                raise ValidationError("Parcel request not found.")

            if parcel.sender_id == request.user.id:
                raise PermissionDenied(
                    "You cannot deliver your own parcel."
                )

            # Reject parcel
            if new_status == "rejected":

                if parcel.status != "pending":
                    raise ValidationError(
                        "This parcel is no longer pending."
                    )

                if parcel.delivery_driver_id is not None:
                    raise ValidationError(
                        "This parcel has already been assigned."
                    )

                parcel.rejected_drivers.add(request.user)

                return Response({
                    "message": "Parcel request rejected successfully."
                })

            # Accept parcel
            if new_status == "accepted":

                if parcel.status != "pending":
                    raise ValidationError(
                        "This parcel is no longer pending."
                    )

                if parcel.delivery_driver_id is not None:
                    raise ValidationError(
                        "Another driver has already accepted this parcel."
                    )

                if parcel.rejected_drivers.filter(
                    id=request.user.id
                ).exists():
                    raise ValidationError(
                        "You have already rejected this parcel."
                    )

                ride_id = request.data.get("ride_id")

                try:
                    ride = Ride.objects.get(
                        id=ride_id,
                        driver=request.user,
                        ride_date=parcel.preferred_delivery_date
                    )
                except (Ride.DoesNotExist, TypeError, ValueError):
                    raise ValidationError(
                        "A matching ride belonging to you is required."
                    )

                if ride.vehicle_type != verification.vehicle_type:
                    raise ValidationError(
                        "Ride vehicle does not match your verified vehicle."
                    )

                if (
                    ride.pickup_latitude is None
                    or ride.pickup_longitude is None
                    or ride.destination_latitude is None
                    or ride.destination_longitude is None
                ):
                    raise ValidationError(
                        "Your ride is missing location coordinates."
                    )

                pickup_distance, _ = get_road_distance(
                    parcel.pickup_latitude,
                    parcel.pickup_longitude,
                    ride.pickup_latitude,
                    ride.pickup_longitude
                )

                destination_distance, _ = get_road_distance(
                    parcel.destination_latitude,
                    parcel.destination_longitude,
                    ride.destination_latitude,
                    ride.destination_longitude
                )

                if (
                    pickup_distance is None
                    or destination_distance is None
                    or pickup_distance > 20
                    or destination_distance > 20
                ):
                    raise ValidationError(
                        "This ride does not match the parcel route."
                    )

                estimated_cost = (
                    Decimal("20")
                    + Decimal(str(
                        pickup_distance + destination_distance
                    )) * Decimal("5")
                    + parcel.parcel_weight * Decimal("10")
                ).quantize(Decimal("0.01"))

                parcel.delivery_driver = request.user
                parcel.matched_ride = ride
                parcel.delivery_cost = estimated_cost
                parcel.status = "accepted"

                parcel.save(update_fields=[
                    "delivery_driver",
                    "matched_ride",
                    "delivery_cost",
                    "status"
                ])

                return Response({
                    "message": "Parcel accepted successfully.",
                    "parcel_id": parcel.id,
                    "ride_id": ride.id,
                    "delivery_cost": parcel.delivery_cost,
                    "status": parcel.status
                })

            # Delivery status updates
            if parcel.delivery_driver_id != request.user.id:
                raise PermissionDenied(
                    "You can only update parcels assigned to you."
                )

            valid_transitions = {
                "accepted": "picked_up",
                "picked_up": "in_transit",
                "in_transit": "delivered"
            }

            expected_status = valid_transitions.get(parcel.status)

            if new_status != expected_status:
                raise ValidationError({
                    "status": (
                        f"Invalid status update. "
                        f"Current status is '{parcel.status}'. "
                        f"Next allowed status is '{expected_status}'."
                    )
                })

            parcel.status = new_status
            parcel.save(update_fields=["status"])

        return Response({
            "message": "Parcel status updated successfully.",
            "parcel_id": parcel.id,
            "status": parcel.status
        })

class PassengerParcelHistoryView(generics.ListAPIView):

    serializer_class = ParcelBookingSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        if self.request.user.role != "passenger":
            raise PermissionDenied(
                "Only passengers can view their parcel history."
            )

        return ParcelBooking.objects.filter(
            sender=self.request.user
        ).select_related(
            "sender", "delivery_driver", "matched_ride"
        ).order_by("-created_at")


class DriverParcelHistoryView(APIView):

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):

        if request.user.role != "driver":
            raise PermissionDenied(
                "Only drivers can view parcel history."
            )

        # Parcels accepted by this driver OR rejected by this driver
        parcels = ParcelBooking.objects.filter(
            Q(delivery_driver=request.user) |
            Q(rejected_drivers=request.user)
        ).select_related(
            "sender", "delivery_driver", "matched_ride"
        ).distinct().order_by("-created_at")

        history = []

        for parcel in parcels:

            if parcel.delivery_driver_id == request.user.id:
                driver_action = "accepted"
            else:
                driver_action = "rejected"

            history.append({
                "id": parcel.id,
                "sender_name": parcel.sender.username,
                "pickup_location": parcel.pickup_location,
                "destination": parcel.destination,
                "parcel_description": parcel.parcel_description,
                "parcel_weight": parcel.parcel_weight,
                "preferred_delivery_date": parcel.preferred_delivery_date,
                "delivery_cost": parcel.delivery_cost,
                "status": parcel.status,
                "driver_action": driver_action,
                "matched_ride": parcel.matched_ride_id,
                "created_at": parcel.created_at,
            })

        return Response({
            "total_history": len(history),
            "parcel_history": history
        })


