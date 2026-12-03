
from rest_framework import generics,  permissions,status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.views import APIView
from rest_framework.response import Response

from .models import DriverVerification
from .serializers import DriverVerificationSerializer


from rest_framework_simplejwt.tokens import RefreshToken

from .models import User
from .serializers import RegisterSerializer, LoginSerializer


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(
            data=request.data,
            context={'request': request}
        )
        serializer.is_valid(raise_exception=True)

        user = serializer.validated_data['user']

        # Generate JWT tokens
        refresh = RefreshToken.for_user(user)

        return Response({
            'message': 'Login successful',

            'refresh': str(refresh),
            'access': str(refresh.access_token),

            'user': {
                'id': user.id,
                'username': user.username,
                'email': user.email,
                'role': user.role,
            }
        }, status=status.HTTP_200_OK)


class DriverVerificationView(generics.ListCreateAPIView):

    serializer_class = DriverVerificationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return DriverVerification.objects.filter(
            driver=self.request.user
        )

    def perform_create(self, serializer):

        if self.request.user.role != 'driver':
            raise ValidationError(
                "Only drivers can submit verification details."
            )

        if DriverVerification.objects.filter(
            driver=self.request.user
        ).exists():
            raise ValidationError(
                "You have already submitted verification details."
            )

        serializer.save(driver=self.request.user)


