import json
import math
import urllib.parse
import urllib.request


def get_road_distance(start_lat, start_lon, end_lat, end_lon):
    """
    Calculate road distance using OSRM.
    If OSRM fails, use Haversine straight-line distance
    as a fallback.
    """

    coordinates = f"{start_lon},{start_lat};{end_lon},{end_lat}"

    url = (
        "https://router.project-osrm.org/route/v1/driving/"
        f"{coordinates}?"
        + urllib.parse.urlencode({
            "overview": "false",
            "alternatives": "false",
            "steps": "false",
        })
    )

    request = urllib.request.Request(
        url,
        headers={"User-Agent": "RideSync-MCA-Project/1.0"}
    )

    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            data = json.loads(response.read().decode("utf-8"))

        if data.get("code") == "Ok" and data.get("routes"):
            route = data["routes"][0]

            distance_km = route["distance"] / 1000
            duration_minutes = route["duration"] / 60

            return round(distance_km, 2), round(duration_minutes, 2)

    except Exception as error:
        print("OSRM lookup failed. Using straight-line fallback:", error)

    # Haversine fallback
    earth_radius_km = 6371

    lat1 = math.radians(start_lat)
    lon1 = math.radians(start_lon)
    lat2 = math.radians(end_lat)
    lon2 = math.radians(end_lon)

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(lat1) * math.cos(lat2)
        * math.sin(dlon / 2) ** 2
    )

    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    distance_km = earth_radius_km * c

    # Approximate duration using 30 km/h
    duration_minutes = (distance_km / 30) * 60

    return round(distance_km, 2), round(duration_minutes, 2)

