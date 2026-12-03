
from rest_framework import generics, permissions, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView
from django.shortcuts import get_object_or_404

from django.db.models import Q

from rides.models import Ride
from rides.serializers import RideSerializer

from .models import Organization, OrganizationMembership
from .serializers import (
    OrganizationSerializer,
    OrganizationMembershipSerializer,
)


# Register an organization
class OrganizationCreateView(generics.CreateAPIView):
    serializer_class = OrganizationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        if Organization.objects.filter(admin=self.request.user).exists():
            raise ValidationError(
                "You have already registered an organization."
            )

        serializer.save(admin=self.request.user)


# View your registered organization
class MyOrganizationView(generics.ListAPIView):
    serializer_class = OrganizationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Organization.objects.filter(admin=self.request.user)


# User requests to join an organization
class JoinOrganizationView(generics.CreateAPIView):
    serializer_class = OrganizationMembershipSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        organization = serializer.validated_data["organization"]

        if not organization.is_verified:
            raise ValidationError(
                "You can only join verified organizations."
            )

        if OrganizationMembership.objects.filter(
            organization=organization,
            user=self.request.user
        ).exists():
            raise ValidationError(
                "You have already requested or joined this organization."
            )

        serializer.save(user=self.request.user)


# Organization admin views membership requests
class OrganizationMembershipListView(generics.ListAPIView):
    serializer_class = OrganizationMembershipSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return OrganizationMembership.objects.filter(
            organization__admin=self.request.user
        ).select_related("organization", "user")


# Organization admin approves or rejects membership
class MembershipStatusUpdateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, pk):
        membership = get_object_or_404(
            OrganizationMembership,
            pk=pk,
            organization__admin=request.user
        )

        new_status = request.data.get("status")

        if new_status not in ["approved", "rejected"]:
            return Response(
                {"error": "Status must be approved or rejected."},
                status=status.HTTP_400_BAD_REQUEST
            )

        membership.status = new_status
        membership.save()

        serializer = OrganizationMembershipSerializer(membership)

        return Response(serializer.data, status=status.HTTP_200_OK)

class VerifiedOrganizationListView(generics.ListAPIView):
    serializer_class = OrganizationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return Organization.objects.filter(
            is_verified=True
        ).order_by("name")

class MyMembershipsView(generics.ListAPIView):
    serializer_class = OrganizationMembershipSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return OrganizationMembership.objects.filter(
            user=self.request.user
        ).select_related("organization").order_by("-joined_at")

# View rides belonging to your organization
class OrganizationRidesView(generics.ListAPIView):

    serializer_class = RideSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):

        user = self.request.user

        accessible_organizations = Organization.objects.filter(
            Q(admin=user) |
            Q(
                memberships__user=user,
                memberships__status="approved"
            )
        ).distinct()

        return Ride.objects.filter(
            ride_visibility="organization",
            organization__in=accessible_organizations
        ).select_related(
            "driver", "organization"
        ).order_by("-created_at")