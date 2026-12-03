
import json
import time
import urllib.parse
import urllib.request


def get_coordinates(place_name):
    """
    Convert a place name into latitude and longitude
    using OpenStreetMap Nominatim.
    """

    url = "https://nominatim.openstreetmap.org/search?" + urllib.parse.urlencode({
        "q": f"{place_name}, Kerala, India",
        "format": "json",
        "limit": 1,
    })

    request = urllib.request.Request(
        url,
        headers={
            "User-Agent": "RideSync-MCA-Project/1.0"
        }
    )

    try:
        with urllib.request.urlopen(request, timeout=10) as response:
            data = json.loads(response.read().decode("utf-8"))

        if not data:
            return None, None

        latitude = float(data[0]["lat"])
        longitude = float(data[0]["lon"])

        return latitude, longitude

    except Exception as error:
        print("Location lookup failed:", error)
        return None, None
