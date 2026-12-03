
from django.urls import path

from .views import (
    OrganizationCreateView,
    MyOrganizationView,
    JoinOrganizationView,
    OrganizationMembershipListView,
    MembershipStatusUpdateView,
    VerifiedOrganizationListView,
    MyMembershipsView,
    OrganizationRidesView,
)

urlpatterns = [
    # Organization
    path("register/",OrganizationCreateView.as_view(),name="organization-register"),
    path("my-organization/",MyOrganizationView.as_view(),name="my-organization"),
    # Organization Membership
    path("join/",JoinOrganizationView.as_view(),name="join-organization"),
    path("members/",OrganizationMembershipListView.as_view(),name="organization-members"),
    path("members/<int:pk>/status/",MembershipStatusUpdateView.as_view(),name="membership-status-update"),
    path("available/",VerifiedOrganizationListView.as_view(),name="verified-organizations"),
    path("my-memberships/",MyMembershipsView.as_view(),name="my-organization-memberships"),
    path("my-organization/rides/",OrganizationRidesView.as_view(),name="organization-rides"),
]
