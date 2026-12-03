
from django.urls import path

from .views import (
    CreateBookingView,
    MyBookingsView,
    DriverBookingRequestsView,
    UpdateBookingStatusView,
    CancelBookingView,
    CreateParcelBookingView,
    ParcelDriverRecommendationView,
    DriverParcelRequestsView,
    UpdateParcelRequestStatusView,
    PassengerParcelHistoryView,
    DriverParcelHistoryView,
)

urlpatterns = [
    path("create/", CreateBookingView.as_view(), name="create-booking"),
    path("my-bookings/", MyBookingsView.as_view(), name="my-bookings"),
    path("requests/", DriverBookingRequestsView.as_view(), name="booking-requests"),
    path("<int:booking_id>/status/", UpdateBookingStatusView.as_view(), name="update-booking-status"),
    path("<int:booking_id>/cancel/", CancelBookingView.as_view(), name="cancel-booking"),

    # Parcel APIs
    path("parcels/create/", CreateParcelBookingView.as_view(), name="create-parcel"),
    path("parcels/<int:parcel_id>/recommendations/", ParcelDriverRecommendationView.as_view(), name="parcel-recommendations"),
    path("parcels/driver-requests/", DriverParcelRequestsView.as_view(), name="driver-parcel-requests"),
    path("parcels/<int:parcel_id>/status/", UpdateParcelRequestStatusView.as_view(), name="update-parcel-status"),

    # Parcel history APIs
    path("parcels/my-parcels/", PassengerParcelHistoryView.as_view(), name="passenger-parcel-history"),
    path("parcels/driver-history/", DriverParcelHistoryView.as_view(), name="driver-parcel-history"),
]

