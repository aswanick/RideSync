
import { useEffect, useState } from "react";
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  useMap,
} from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "./LiveRideTracking.css";

// Fix default Leaflet marker icons
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl:
    "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

function MapUpdater({ position }) {
  const map = useMap();

  useEffect(() => {
    if (position) {
      map.setView(position, 15);
    }
  }, [position, map]);

  return null;
}

function LiveRideTracking({ rideId, token, mode }) {
  const [position, setPosition] = useState(null);
  const [tracking, setTracking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const API = "https://ridesync-backend-p7x5.onrender.com";

  // Send driver's current location to backend
  const updateLocation = async (latitude, longitude) => {
    const response = await fetch(
      `${API}/${rideId}/tracking/update/`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ latitude, longitude }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to update location.");
    }
  };

  // Start driver location sharing
  const startTracking = async () => {
    setLoading(true);
    setError("");
    setMessage("");

    if (!navigator.geolocation) {
      setError("Geolocation is not supported by this browser.");
      setLoading(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (location) => {
        try {
          const startResponse = await fetch(
            `${API}/${rideId}/tracking/start/`,
            {
              method: "POST",
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );

          const startData = await startResponse.json();

          if (!startResponse.ok) {
            throw new Error(
              startData.error || "Unable to start tracking."
            );
          }

          await updateLocation(
            location.coords.latitude,
            location.coords.longitude
          );

          setPosition([
            location.coords.latitude,
            location.coords.longitude,
          ]);

          setTracking(true);
          setMessage("Live location sharing started.");

        } catch (err) {
          setError(err.message);
        } finally {
          setLoading(false);
        }
      },
      () => {
        setError(
          "Unable to access your location. Please allow location permission."
        );
        setLoading(false);
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      }
    );
  };

  // Stop driver location sharing
  const stopTracking = async () => {
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API}/${rideId}/tracking/stop/`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to stop tracking.");
      }

      setTracking(false);
      setMessage("Live location sharing stopped.");

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Driver: watch GPS and send updates
  useEffect(() => {
    if (mode !== "driver" || !tracking) return;

    const watchId = navigator.geolocation.watchPosition(
      async (location) => {
        try {
          await updateLocation(
            location.coords.latitude,
            location.coords.longitude
          );
        } catch (err) {
          setError(err.message);
        }
      },
      () => {
        setError("Unable to read your current GPS location.");
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 15000,
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watchId);
    };
  }, [tracking, mode, rideId]);

  // Passenger: fetch driver's location every 5 seconds
  useEffect(() => {
    if (mode !== "passenger") return;

    let active = true;

    const fetchLocation = async () => {
      try {
        const response = await fetch(
          `${API}/${rideId}/tracking/`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await response.json();

        if (!active) return;

        if (response.ok) {
          setPosition([data.latitude, data.longitude]);
          setMessage("");
        } else if (response.status === 404) {
          setPosition(null);
          setMessage(
            data.message || "Driver has not started tracking yet."
          );
        } else {
          setError(data.detail || data.error || "Unable to load location.");
        }
      } catch (err) {
        if (active) {
          setError("Unable to connect to the server.");
        }
      }
    };

    fetchLocation();

    const interval = setInterval(fetchLocation, 5000);

    return () => {
      active = false;
      clearInterval(interval);
    };
  }, [rideId, token, mode]);

  return (
    <div className="live-tracking-container">
      <h3>Live Ride Tracking</h3>

      {mode === "driver" && (
        <div className="tracking-actions">
          {!tracking ? (
            <button onClick={startTracking} disabled={loading}>
              {loading ? "Starting..." : "Start Tracking"}
            </button>
          ) : (
            <button onClick={stopTracking} disabled={loading}>
              {loading ? "Stopping..." : "Stop Tracking"}
            </button>
          )}
        </div>
      )}

      {message && <p className="tracking-message">{message}</p>}
      {error && <p className="tracking-error">{error}</p>}

      {position && (
        <MapContainer
          center={position}
          zoom={15}
          scrollWheelZoom={true}
          className="live-tracking-map"
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />

          <MapUpdater position={position} />

          <Marker position={position}>
            <Popup>
              {mode === "driver"
                ? "Your current location"
                : "Driver's current location"}
            </Popup>
          </Marker>
        </MapContainer>
      )}
    </div>
  );
}

export default LiveRideTracking;
