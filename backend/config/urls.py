
from django.contrib import admin
from django.urls import path,include
from django.http import HttpResponse

def home(request):
    return HttpResponse("Welcome to RideSync API!")




urlpatterns = [
    path('', home, name='home'),
    path('admin/', admin.site.urls),
    path('api/users/', include('users.urls')),
    path('api/rides/', include('rides.urls')),
    path('api/bookings/', include('bookings.urls')),
    path("api/safety/", include("safety.urls")),
    path("api/organizations/", include("organizations.urls")),
]
