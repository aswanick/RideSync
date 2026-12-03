
from django.urls import path
from .views import RideListCreateView, DriverRideListView ,  RideMatchingView
from .tracking_views import (
    StartRideTrackingView,
    UpdateRideLocationView,
    ViewRideTrackingView,
    StopRideTrackingView,
)

urlpatterns = [
    path("", RideListCreateView.as_view(), name="ride-list-create"),
    path("my-rides/", DriverRideListView.as_view(), name="my-rides"),
    path("match/", RideMatchingView.as_view(), name="ride-match"),
    path("<int:ride_id>/tracking/start/", StartRideTrackingView.as_view()),
    path("<int:ride_id>/tracking/update/", UpdateRideLocationView.as_view()),
    path("<int:ride_id>/tracking/", ViewRideTrackingView.as_view()),
    path("<int:ride_id>/tracking/stop/", StopRideTrackingView.as_view()),
]
