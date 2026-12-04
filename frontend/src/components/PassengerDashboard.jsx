import { useEffect, useState } from "react";
import "./Dashboard.css";
import LiveRideTracking from "./LiveRideTracking";

const API = import.meta.env.VITE_API_URL;

function PassengerDashboard() {
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const token = localStorage.getItem("access");

  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showRides, setShowRides] = useState(false);
  const [trackingRideId, setTrackingRideId] = useState(null);

  // Car Pooling / Bike Pooling
  const [vehicleType, setVehicleType] = useState("car");

  // Ride search
  const [pickupSearch, setPickupSearch] = useState("");
  const [destinationSearch, setDestinationSearch] = useState("");
  const [rideDate, setRideDate] = useState("");
  const [preferredTime, setPreferredTime] = useState("");
  const [searchSeats, setSearchSeats] = useState(1);

  const [selectedSeats, setSelectedSeats] = useState({});
  const [bookingMessage, setBookingMessage] = useState("");
  const [bookingError, setBookingError] = useState("");
  const [bookingLoading, setBookingLoading] = useState(null);

  const [showBookings, setShowBookings] = useState(false);
  const [myBookings, setMyBookings] = useState([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);

  // SOS
  const [sosLoading, setSosLoading] = useState(false);
  const [sosMessage, setSosMessage] = useState("");

  // SOS Alert History
  const [showSOSHistory, setShowSOSHistory] = useState(false);
  const [sosAlerts, setSosAlerts] = useState([]);
  const [sosHistoryLoading, setSosHistoryLoading] = useState(false);
  const [sosHistoryError, setSosHistoryError] = useState("");

  // Emergency Contacts
  const [showContacts, setShowContacts] = useState(false);
  const [contacts, setContacts] = useState([]);
  const [contactName, setContactName] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [contactRelationship, setContactRelationship] = useState("");
  const [contactsLoading, setContactsLoading] = useState(false);
  const [contactMessage, setContactMessage] = useState("");
  const [contactError, setContactError] = useState("");

  // Parcel Delivery
  const [showParcel, setShowParcel] = useState(false);
  const [parcelData, setParcelData] = useState({
    pickup_location: "",
    destination: "",
    preferred_delivery_date: "",
    parcel_description: "",
    parcel_weight: "",
  });

  const [parcelLoading, setParcelLoading] = useState(false);
  const [parcelMessage, setParcelMessage] = useState("");
  const [parcelError, setParcelError] = useState("");
  const [createdParcel, setCreatedParcel] = useState(null);
  const [parcelRecommendations, setParcelRecommendations] = useState([]);

  // My Parcel History
  const [showParcelHistory, setShowParcelHistory] = useState(false);
  const [parcelHistory, setParcelHistory] = useState([]);
  const [parcelHistoryLoading, setParcelHistoryLoading] = useState(false);
  const [parcelHistoryError, setParcelHistoryError] = useState("");

  // Organization
  const [showOrganizations, setShowOrganizations] = useState(false);
  const [organizations, setOrganizations] = useState([]);
  const [myMemberships, setMyMemberships] = useState([]);
  const [organizationLoading, setOrganizationLoading] = useState(false);
  const [membershipLoading, setMembershipLoading] = useState(null);
  const [organizationMessage, setOrganizationMessage] = useState("");
  const [organizationError, setOrganizationError] = useState("");

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    window.location.href = "/login/";
  };

  // Get all available rides
  const fetchRides = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/api/rides/`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        setRides(Array.isArray(data) ? data : data.results || []);
      } else {
        setError(data.error || data.detail || "Unable to load rides.");
      }
    } catch (err) {
      setError("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  // AI Smart Ride Recommendation Search
  const handleSearchRides = async (e) => {
    e.preventDefault();

    if (
      !pickupSearch.trim() ||
      !destinationSearch.trim() ||
      !rideDate ||
      Number(searchSeats) < 1
    ) {
      setError("Please enter all search details.");
      return;
    }

    setLoading(true);
    setError("");
    setRides([]);

    try {
      const params = new URLSearchParams({
        pickup: pickupSearch.trim(),
        destination: destinationSearch.trim(),
        ride_date: rideDate,
        seats: searchSeats,
        vehicle_type: vehicleType,
      });

      if (preferredTime) {
        params.append("preferred_time", preferredTime);
      }

      const response = await fetch(
        `${API}/api/rides/match/?${params.toString()}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.ok) {
        setRides(Array.isArray(data) ? data : data.results || []);
      } else {
        setError(data.error || data.detail || "Unable to search rides.");
      }
    } catch (err) {
      setError("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  // Get passenger bookings
  const fetchMyBookings = async () => {
    setBookingsLoading(true);
    setBookingError("");

    try {
      const response = await fetch(`${API}/api/bookings/my-bookings/`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        setMyBookings(Array.isArray(data) ? data : data.results || []);
      } else {
        setBookingError("Unable to load your bookings.");
      }
    } catch (err) {
      setBookingError("Unable to connect to the server.");
    } finally {
      setBookingsLoading(false);
    }
  };

  // Get SOS Alert History
  const fetchSOSHistory = async () => {
    setSosHistoryLoading(true);
    setSosHistoryError("");

    try {
      const response = await fetch(`${API}/api/safety/my-alerts/`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        setSosAlerts(Array.isArray(data) ? data : data.results || []);
      } else {
        setSosHistoryError(
          data.detail || "Unable to load SOS history."
        );
      }
    } catch (err) {
      setSosHistoryError("Unable to connect to the server.");
    } finally {
      setSosHistoryLoading(false);
    }
  };

  // Get Emergency Contacts
  const fetchContacts = async () => {
    setContactsLoading(true);
    setContactError("");

    try {
      const response = await fetch(`${API}/api/safety/contacts/`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json();

      if (response.ok) {
        setContacts(Array.isArray(data) ? data : data.results || []);
      } else {
        setContactError("Unable to load emergency contacts.");
      }
    } catch (err) {
      setContactError("Unable to connect to the server.");
    } finally {
      setContactsLoading(false);
    }
  };

  // Add Emergency Contact
  const handleAddContact = async (e) => {
    e.preventDefault();

    setContactMessage("");
    setContactError("");

    if (
      !contactName.trim() ||
      !contactPhone.trim() ||
      !contactRelationship.trim()
    ) {
      setContactError("Please fill in all fields.");
      return;
    }

    try {
      const response = await fetch(`${API}/api/safety/contacts/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: contactName,
          phone: contactPhone,
          relationship: contactRelationship,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setContactMessage("Emergency contact added successfully!");
        setContactName("");
        setContactPhone("");
        setContactRelationship("");
        fetchContacts();
      } else {
        setContactError(JSON.stringify(data));
      }
    } catch (err) {
      setContactError("Unable to connect to the server.");
    }
  };

  // Create Parcel Request
  const handleCreateParcel = async (e) => {
    e.preventDefault();

    setParcelLoading(true);
    setParcelMessage("");
    setParcelError("");
    setCreatedParcel(null);
    setParcelRecommendations([]);

    try {
      const response = await fetch(
        `${API}/api/bookings/parcels/create/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(parcelData),
        }
      );

      const data = await response.json();

      if (response.ok) {
        setCreatedParcel(data);
        setParcelMessage("Parcel request created successfully!");

        // Get recommended drivers
        const recommendationResponse = await fetch(
          `${API}/api/bookings/parcels/${data.id}/recommendations/`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const recommendationData = await recommendationResponse.json();

        if (recommendationResponse.ok) {
          setParcelRecommendations(
            recommendationData.recommendations || []
          );
        } else {
          setParcelError(
            recommendationData.detail ||
              "Parcel created, but recommendations could not be loaded."
          );
        }

        setParcelData({
          pickup_location: "",
          destination: "",
          preferred_delivery_date: "",
          parcel_description: "",
          parcel_weight: "",
        });
      } else {
        setParcelError(JSON.stringify(data));
      }
    } catch (error) {
      setParcelError("Unable to connect to the server.");
    } finally {
      setParcelLoading(false);
    }
  };

  // Fetch My Parcel History
  const fetchParcelHistory = async () => {
    setParcelHistoryLoading(true);
    setParcelHistoryError("");

    try {
      const response = await fetch(
        `${API}/api/bookings/parcels/my-parcels/`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.ok) {
        setParcelHistory(
          Array.isArray(data) ? data : data.results || []
        );
      } else {
        setParcelHistoryError(
          data.detail || "Unable to load parcel history."
        );
      }
    } catch (err) {
      setParcelHistoryError("Unable to connect to the server.");
    } finally {
      setParcelHistoryLoading(false);
    }
  };

  // Fetch verified organizations
  const fetchOrganizations = async () => {
    setOrganizationLoading(true);
    setOrganizationError("");

    try {
      const response = await fetch(
        `${API}/api/organizations/available/`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.ok) {
        setOrganizations(
          Array.isArray(data) ? data : data.results || []
        );
      } else {
        setOrganizationError(
          data.detail || "Unable to load organizations."
        );
      }
    } catch (err) {
      setOrganizationError("Unable to connect to the server.");
    } finally {
      setOrganizationLoading(false);
    }
  };

  // Fetch my organization membership requests
  const fetchMyMemberships = async () => {
    try {
      const response = await fetch(
        `${API}/api/organizations/my-memberships/`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.ok) {
        setMyMemberships(
          Array.isArray(data) ? data : data.results || []
        );
      } else {
        setOrganizationError(
          data.detail || "Unable to load membership status."
        );
      }
    } catch (err) {
      setOrganizationError("Unable to connect to the server.");
    }
  };

  // Request to join an organization
  const handleJoinOrganization = async (organizationId) => {
    setMembershipLoading(organizationId);
    setOrganizationMessage("");
    setOrganizationError("");

    try {
      const response = await fetch(
        `${API}/api/organizations/join/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            organization: organizationId,
          }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        setOrganizationMessage(
          "Membership request submitted successfully!"
        );

        await fetchMyMemberships();
      } else {
        setOrganizationError(
          data.detail || JSON.stringify(data)
        );
      }
    } catch (err) {
      setOrganizationError("Unable to connect to the server.");
    } finally {
      setMembershipLoading(null);
    }
  };

  // Delete Emergency Contact
  const handleDeleteContact = async (contactId) => {
    const confirmDelete = window.confirm(
      "Are you sure you want to delete this contact?"
    );

    if (!confirmDelete) return;

    try {
      const response = await fetch(
        `${API}/api/safety/contacts/${contactId}/`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      if (response.ok || response.status === 204) {
        setContactMessage("Contact deleted successfully!");
        fetchContacts();
      } else {
        setContactError("Unable to delete contact.");
      }
    } catch (err) {
      setContactError("Unable to connect to the server.");
    }
  };

  // Load rides when dashboard opens
  useEffect(() => {
    if (token) {
      fetchRides();
    } else {
      setError("Please login again to view available rides.");
    }
  }, []);

  // Automatically refresh parcel history every 5 seconds
  useEffect(() => {
    if (!showParcelHistory) return;

    const interval = setInterval(() => {
      fetchParcelHistory();
    }, 5000);

    return () => clearInterval(interval);
  }, [showParcelHistory]);

  // Filter rides by selected vehicle type
  const filteredRides = rides.filter(
    (ride) => ride.vehicle_type === vehicleType
  );

  const publicRides = filteredRides.filter(
    (ride) => ride.ride_visibility === "public"
  );

  const organizationRides = filteredRides.filter(
    (ride) => ride.ride_visibility === "organization"
  );

  // Book a ride
  const handleBookRide = async (ride) => {
    const seats = Number(selectedSeats[ride.id] || 1);

    if (seats < 1 || seats > ride.available_seats) {
      setBookingError("Please select a valid number of seats.");
      return;
    }

    setBookingMessage("");
    setBookingError("");
    setBookingLoading(ride.id);

    try {
      const response = await fetch(
        `${API}/api/bookings/create/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            ride: ride.id,
            seats_booked: seats,
          }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        setBookingMessage(
          `Booking successful! Your booking ID is ${data.id}. Status: Pending.`
        );

        setSelectedSeats({
          ...selectedSeats,
          [ride.id]: 1,
        });

        fetchMyBookings();
      } else {
        setBookingError(
          Object.entries(data)
            .map(([key, value]) =>
              `${key}: ${
                Array.isArray(value)
                  ? value.join(", ")
                  : typeof value === "object"
                    ? JSON.stringify(value)
                    : value
              }`
            )
            .join(" | ")
        );
      }
    } catch (err) {
      setBookingError("Unable to connect to the server.");
    } finally {
      setBookingLoading(null);
    }
  };

  // Cancel booking
  const handleCancelBooking = async (bookingId) => {
    const confirmCancel = window.confirm(
      "Are you sure you want to cancel this booking?"
    );

    if (!confirmCancel) return;

    setBookingError("");
    setBookingMessage("");

    try {
      const response = await fetch(
        `${API}/api/bookings/${bookingId}/cancel/`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data =
        response.status === 204 ? {} : await response.json();

      if (response.ok) {
        setBookingMessage(
          `Booking #${bookingId} cancelled successfully.`
        );

        fetchMyBookings();
      } else {
        setBookingError(
          Object.entries(data)
            .map(([key, value]) =>
              `${key}: ${
                Array.isArray(value)
                  ? value.join(", ")
                  : typeof value === "object"
                    ? JSON.stringify(value)
                    : value
              }`
            )
            .join(" | ")
        );
      }
    } catch (err) {
      setBookingError("Unable to connect to the server.");
    }
  };

  // SOS
  const handleSOS = async () => {
    const confirmSOS = window.confirm(
      "Are you sure you want to send an SOS emergency alert?"
    );

    if (!confirmSOS) return;

    setSosLoading(true);
    setSosMessage("");

    try {
      const response = await fetch(`${API}/api/safety/sos/`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          message: "Emergency assistance required.",
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSosMessage(
          "🚨 SOS alert sent successfully. Help has been notified."
        );
      } else {
        setSosMessage(data.detail || "Unable to send SOS alert.");
      }
    } catch (err) {
      setSosMessage("Unable to connect to the server.");
    } finally {
      setSosLoading(false);
    }
  };

  return (
    <div className="dashboard-page">
      {/* Navbar */}
      <nav className="dashboard-nav">
        <h2>RideSync</h2>
        <button onClick={handleLogout}>Logout</button>
      </nav>

      <main className="dashboard-content">
        {/* Welcome */}
        <h1>
          Welcome, {user.first_name || user.username || "Passenger"}!
        </h1>

        <p>Find comfortable and affordable rides with RideSync.</p>

        {/* Dashboard Cards */}
        <div className="dashboard-cards">
          <div className="dashboard-card">
            <h3>Car & Bike Pooling</h3>
            <p>Find rides that match your route and travel date.</p>

            <button
              onClick={() => {
                setShowRides(true);
                setShowBookings(false);
                setShowSOSHistory(false);
                setShowContacts(false);
                setError("");
                setBookingMessage("");
                setBookingError("");
                fetchRides();
              }}
            >
              Find a Ride
            </button>
          </div>

          <div className="dashboard-card">
            <h3>My Bookings</h3>
            <p>View and manage your ride bookings.</p>

            <button
              onClick={() => {
                setShowBookings(true);
                setShowRides(false);
                setShowSOSHistory(false);
                setShowContacts(false);
                setBookingMessage("");
                setBookingError("");
                fetchMyBookings();
              }}
            >
              View Bookings
            </button>
          </div>

          <div className="dashboard-card">
            <h3>My Profile</h3>
            <p>View your account information.</p>

            <button
              onClick={() =>
                alert(
                  `Username: ${user.username || "Not available"}\nEmail: ${
                    user.email || "Not available"
                  }\nRole: ${user.role || "Passenger"}`
                )
              }
            >
              View Profile
            </button>
          </div>

          <div className="dashboard-card sos-card">
            <h3>Emergency SOS</h3>
            <p>
              Send an emergency alert if you need immediate assistance.
            </p>

            <button
              className="sos-button"
              onClick={handleSOS}
              disabled={sosLoading}
            >
              {sosLoading ? "Sending..." : "🚨 SOS"}
            </button>

            {sosMessage && (
              <p className="sos-message">{sosMessage}</p>
            )}
          </div>

          <div className="dashboard-card">
            <h3>SOS Alert History</h3>
            <p>
              View your previous emergency alerts and their status.
            </p>

            <button
              onClick={() => {
                setShowSOSHistory(true);
                setShowRides(false);
                setShowBookings(false);
                setShowContacts(false);
                fetchSOSHistory();
              }}
            >
              View SOS History
            </button>
          </div>

          <div className="dashboard-card">
            <h3>📞 Emergency Contacts</h3>
            <p>Save people to contact during an emergency.</p>

            <button
              onClick={() => {
                setShowContacts(true);
                setShowRides(false);
                setShowBookings(false);
                setShowSOSHistory(false);
                setContactMessage("");
                setContactError("");
                fetchContacts();
              }}
            >
              Manage Contacts
            </button>
          </div>

          <div className="dashboard-card">
            <h3>📦 Send Parcel</h3>
            <p>
              Send parcels through verified drivers travelling on your
              route.
            </p>

            <button
              onClick={() => {
                setShowParcel(true);
                setShowRides(false);
                setShowBookings(false);
                setShowSOSHistory(false);
                setShowContacts(false);
                setParcelMessage("");
                setParcelError("");
                setCreatedParcel(null);
                setParcelRecommendations([]);
              }}
            >
              Send a Parcel
            </button>
          </div>

          <div className="dashboard-card">
            <h3>📋 My Parcel History</h3>
            <p>Track your parcel requests and delivery status.</p>

            <button
              onClick={() => {
                setShowParcelHistory(true);
                setShowParcel(false);
                setShowRides(false);
                setShowBookings(false);
                setShowSOSHistory(false);
                setShowContacts(false);
                fetchParcelHistory();
              }}
            >
              View Parcel History
            </button>
          </div>

          <div className="dashboard-card">
            <h3>🏢 Organizations</h3>
            <p>
              Explore verified colleges and companies and request
              membership.
            </p>

            <button
              onClick={() => {
                setShowOrganizations(true);
                setShowRides(false);
                setShowBookings(false);
                setShowSOSHistory(false);
                setShowContacts(false);
                setShowParcel(false);
                setShowParcelHistory(false);

                setOrganizationMessage("");
                setOrganizationError("");

                fetchOrganizations();
                fetchMyMemberships();
              }}
            >
              Explore Organizations
            </button>
          </div>
        </div>

        {/* SEND PARCEL */}
        {showParcel && (
          <div className="my-rides-section">
            <h2>📦 Send a Parcel</h2>

            <button
              type="button"
              onClick={() => {
                setShowParcel(false);
                setParcelMessage("");
                setParcelError("");
                setCreatedParcel(null);
                setParcelRecommendations([]);
              }}
            >
              Back to Dashboard
            </button>

            <form
              className="ride-search"
              onSubmit={handleCreateParcel}
            >
              <input
                type="text"
                placeholder="Pickup Location"
                value={parcelData.pickup_location}
                onChange={(e) =>
                  setParcelData({
                    ...parcelData,
                    pickup_location: e.target.value,
                  })
                }
                required
              />

              <input
                type="text"
                placeholder="Destination"
                value={parcelData.destination}
                onChange={(e) =>
                  setParcelData({
                    ...parcelData,
                    destination: e.target.value,
                  })
                }
                required
              />

              <input
                type="date"
                min={new Date().toISOString().split("T")[0]}
                value={parcelData.preferred_delivery_date}
                onChange={(e) =>
                  setParcelData({
                    ...parcelData,
                    preferred_delivery_date: e.target.value,
                  })
                }
                required
              />

              <input
                type="number"
                placeholder="Parcel Weight (kg)"
                min="0.01"
                step="0.01"
                value={parcelData.parcel_weight}
                onChange={(e) =>
                  setParcelData({
                    ...parcelData,
                    parcel_weight: e.target.value,
                  })
                }
                required
              />

              <textarea
                placeholder="Parcel Description"
                value={parcelData.parcel_description}
                onChange={(e) =>
                  setParcelData({
                    ...parcelData,
                    parcel_description: e.target.value,
                  })
                }
                required
              />

              <button type="submit" disabled={parcelLoading}>
                {parcelLoading
                  ? "Submitting..."
                  : "Find Parcel Drivers"}
              </button>
            </form>

            {parcelMessage && (
              <p className="login-success">{parcelMessage}</p>
            )}

            {parcelError && (
              <p className="login-error">{parcelError}</p>
            )}

            {createdParcel && (
              <div className="my-rides-list">
                <h3>Parcel Request #{createdParcel.id}</h3>

                <p>
                  <strong>Estimated Delivery Cost:</strong>{" "}
                  ₹{createdParcel.delivery_cost}
                </p>

                <h3>Recommended Drivers</h3>

                {parcelRecommendations.length === 0 ? (
                  <p>
                    No suitable verified drivers found for this route
                    and date.
                  </p>
                ) : (
                  parcelRecommendations.map((driver) => (
                    <div
                      className="my-ride-card"
                      key={driver.ride_id}
                    >
                      <h3>
                        {driver.pickup_location} → {driver.destination}
                      </h3>

                      <p>
                        <strong>Driver:</strong> {driver.driver_name}
                      </p>

                      <p>
                        <strong>Vehicle:</strong> {driver.vehicle_type}
                      </p>

                      <p>
                        <strong>Departure:</strong>{" "}
                        {driver.departure_time}
                      </p>

                      <p>
                        <strong>Pickup Distance:</strong>{" "}
                        {driver.pickup_distance_km} km
                      </p>

                      <p>
                        <strong>Destination Distance:</strong>{" "}
                        {driver.destination_distance_km} km
                      </p>

                      <p>
                        <strong>Estimated Delivery Cost:</strong>{" "}
                        ₹{driver.estimated_delivery_cost}
                      </p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        )}

        {/* AVAILABLE RIDES */}
        {showRides && (
          <div className="available-rides-section">
            <h2>Find Your Ride</h2>

            {bookingMessage && (
              <p className="login-success">{bookingMessage}</p>
            )}

            {bookingError && (
              <p className="login-error">{bookingError}</p>
            )}

            {/* Vehicle Type Selection */}
            <div className="ride-search">
              <button
                type="button"
                onClick={() => {
                  setVehicleType("car");
                  setRides([]);
                }}
                style={{
                  background:
                    vehicleType === "car" ? "#7C3AED" : "#292344",
                }}
              >
                🚗 Car Pooling
              </button>

              <button
                type="button"
                onClick={() => {
                  setVehicleType("bike");
                  setRides([]);
                }}
                style={{
                  background:
                    vehicleType === "bike" ? "#7C3AED" : "#292344",
                }}
              >
                🏍️ Bike Pooling
              </button>
            </div>

            <h3>
              {vehicleType === "car"
                ? "Search Car Rides"
                : "Search Bike Rides"}
            </h3>

            {/* Route Search */}
            <form
              className="ride-search"
              onSubmit={handleSearchRides}
            >
              <input
                type="text"
                placeholder="Pickup location"
                value={pickupSearch}
                onChange={(e) => setPickupSearch(e.target.value)}
                required
              />

              <input
                type="text"
                placeholder="Destination"
                value={destinationSearch}
                onChange={(e) =>
                  setDestinationSearch(e.target.value)
                }
                required
              />

              <input
                type="date"
                value={rideDate}
                min={new Date().toISOString().split("T")[0]}
                onChange={(e) => setRideDate(e.target.value)}
                required
              />

              <input
                type="time"
                value={preferredTime}
                onChange={(e) => setPreferredTime(e.target.value)}
              />

              <input
                type="number"
                placeholder="Number of seats"
                min="1"
                value={searchSeats}
                onChange={(e) => setSearchSeats(e.target.value)}
                required
              />

              <button type="submit" disabled={loading}>
                {loading
                  ? "Finding Recommendations..."
                  : "Find AI Recommended Rides"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setPickupSearch("");
                  setDestinationSearch("");
                  setRideDate("");
                  setPreferredTime("");
                  setSearchSeats(1);
                  setRides([]);
                  setError("");
                }}
              >
                Clear Search
              </button>
            </form>

            {/* Search Results */}
            <div className="my-rides-list">
              {loading && <p>Finding recommended rides...</p>}

              {!loading && error && (
                <p className="login-error">{error}</p>
              )}

              {!loading && !error && filteredRides.length === 0 && (
                <p>
                  No matching {vehicleType} rides found. Try another
                  route, date or departure time.
                </p>
              )}

              {!loading && !error && filteredRides.length > 0 && (
                <>
                  {/* PUBLIC RIDES */}
                  <h3>🌍 Public Rides ({publicRides.length})</h3>

                  {publicRides.length === 0 ? (
                    <p>No public rides found.</p>
                  ) : (
                    publicRides.map((ride) => (
                      <div className="my-ride-card" key={ride.id}>
                        <h3>
                          {ride.pickup_location} → {ride.destination}
                        </h3>

                        {ride.recommendation_score !== undefined && (
                          <p>
                            <strong>Recommendation Match:</strong>{" "}
                            {ride.recommendation_score}%
                          </p>
                        )}

                        <p>
                          <strong>Ride Type:</strong> Public Ride
                        </p>

                        <p>
                          <strong>Vehicle:</strong>{" "}
                          {ride.vehicle_type === "bike"
                            ? "🏍️ Bike Pooling"
                            : "🚗 Car Pooling"}
                        </p>

                        <p>
                          <strong>Date:</strong> {ride.ride_date}
                        </p>
                        <p>
                          <strong>Departure:</strong>{" "}
                          {ride.departure_time}
                        </p>
                        <p>
                          <strong>Available Seats:</strong>{" "}
                          {ride.available_seats}
                        </p>
                        <p>
                          <strong>Total Trip Cost:</strong>{" "}
                          ₹{ride.total_trip_cost}
                        </p>

                        <p>
                          <strong>Description:</strong>{" "}
                          {ride.description || "No description available"}
                        </p>

                        <label>Select Seats:</label>

                        <input
                          type="number"
                          min="1"
                          max={ride.available_seats}
                          value={selectedSeats[ride.id] || 1}
                          onChange={(e) =>
                            setSelectedSeats({
                              ...selectedSeats,
                              [ride.id]: e.target.value,
                            })
                          }
                        />

                        <button
                          onClick={() => handleBookRide(ride)}
                          disabled={bookingLoading === ride.id}
                        >
                          {bookingLoading === ride.id
                            ? "Booking..."
                            : "Book Now"}
                        </button>
                      </div>
                    ))
                  )}

                  {/* ORGANIZATION RIDES */}
                  <h3>
                    🏢 My Organization Rides (
                    {organizationRides.length})
                  </h3>

                  {organizationRides.length === 0 ? (
                    <p>
                      No organization rides available for your
                      membership.
                    </p>
                  ) : (
                    organizationRides.map((ride) => (
                      <div className="my-ride-card" key={ride.id}>
                        <h3>
                          {ride.pickup_location} → {ride.destination}
                        </h3>

                        {ride.recommendation_score !== undefined && (
                          <p>
                            <strong>Recommendation Match:</strong>{" "}
                            {ride.recommendation_score}%
                          </p>
                        )}

                        <p>
                          <strong>Ride Type:</strong> Organization Ride
                        </p>

                        <p>
                          <strong>Vehicle:</strong>{" "}
                          {ride.vehicle_type === "bike"
                            ? "🏍️ Bike Pooling"
                            : "🚗 Car Pooling"}
                        </p>

                        <p>
                          <strong>Date:</strong> {ride.ride_date}
                        </p>
                        <p>
                          <strong>Departure:</strong>{" "}
                          {ride.departure_time}
                        </p>
                        <p>
                          <strong>Available Seats:</strong>{" "}
                          {ride.available_seats}
                        </p>
                        <p>
                          <strong>Total Trip Cost:</strong>{" "}
                          ₹{ride.total_trip_cost}
                        </p>

                        <p>
                          <strong>Description:</strong>{" "}
                          {ride.description || "No description available"}
                        </p>

                        <label>Select Seats:</label>

                        <input
                          type="number"
                          min="1"
                          max={ride.available_seats}
                          value={selectedSeats[ride.id] || 1}
                          onChange={(e) =>
                            setSelectedSeats({
                              ...selectedSeats,
                              [ride.id]: e.target.value,
                            })
                          }
                        />

                        <button
                          onClick={() => handleBookRide(ride)}
                          disabled={bookingLoading === ride.id}
                        >
                          {bookingLoading === ride.id
                            ? "Booking..."
                            : "Book Now"}
                        </button>
                      </div>
                    ))
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {/* ORGANIZATIONS */}
        {showOrganizations && (
          <div className="my-rides-section">
            <h2>🏢 Verified Organizations</h2>

            <button
              type="button"
              onClick={() => {
                setShowOrganizations(false);
                setOrganizationMessage("");
                setOrganizationError("");
              }}
            >
              Back to Dashboard
            </button>

            {organizationMessage && (
              <p className="login-success">{organizationMessage}</p>
            )}

            {organizationError && (
              <p className="login-error">{organizationError}</p>
            )}

            {organizationLoading && (
              <p>Loading verified organizations...</p>
            )}

            {!organizationLoading && organizations.length === 0 && (
              <p>
                No verified organizations are currently available.
              </p>
            )}

            {!organizationLoading && organizations.length > 0 && (
              <div className="my-rides-list">
                {organizations.map((organization) => {
                  const membership = myMemberships.find(
                    (item) =>
                      item.organization === organization.id
                  );

                  return (
                    <div
                      className="my-ride-card"
                      key={organization.id}
                    >
                      <h3>{organization.name}</h3>

                      <p>
                        <strong>Type:</strong>{" "}
                        {organization.organization_type === "college"
                          ? "College"
                          : "Company"}
                      </p>

                      <p>
                        <strong>Address:</strong>{" "}
                        {organization.address}
                      </p>

                      <p>
                        <strong>Email:</strong> {organization.email}
                      </p>

                      <p>
                        <strong>Phone:</strong> {organization.phone}
                      </p>

                      <p>
                        <strong>Managed by:</strong>{" "}
                        {organization.admin}
                      </p>

                      {membership ? (
                        <p>
                          <strong>Membership Status:</strong>{" "}
                          <span
                            className={`booking-status ${membership.status}`}
                          >
                            {membership.status.toUpperCase()}
                          </span>
                        </p>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            handleJoinOrganization(organization.id)
                          }
                          disabled={
                            membershipLoading === organization.id
                          }
                        >
                          {membershipLoading === organization.id
                            ? "Requesting..."
                            : "Request to Join"}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* MY PARCEL HISTORY */}
        {showParcelHistory && (
          <div className="my-rides-section">
            <h2>📦 My Parcel History</h2>

            <button
              type="button"
              onClick={() => {
                setShowParcelHistory(false);
                setParcelHistoryError("");
              }}
            >
              Back to Dashboard
            </button>

            <button
              type="button"
              onClick={fetchParcelHistory}
              disabled={parcelHistoryLoading}
            >
              {parcelHistoryLoading
                ? "Refreshing..."
                : "Refresh History"}
            </button>

            {parcelHistoryLoading && (
              <p>Loading parcel history...</p>
            )}

            {parcelHistoryError && (
              <p className="login-error">{parcelHistoryError}</p>
            )}

            {!parcelHistoryLoading &&
              !parcelHistoryError &&
              parcelHistory.length === 0 && (
                <p>You have not sent any parcels yet.</p>
              )}

            {!parcelHistoryLoading &&
              parcelHistory.length > 0 && (
                <div className="my-rides-list">
                  {parcelHistory.map((parcel) => (
                    <div className="my-ride-card" key={parcel.id}>
                      <h3>Parcel #{parcel.id}</h3>

                      <p>
                        <strong>Pickup:</strong>{" "}
                        {parcel.pickup_location}
                      </p>

                      <p>
                        <strong>Destination:</strong>{" "}
                        {parcel.destination}
                      </p>

                      <p>
                        <strong>Description:</strong>{" "}
                        {parcel.parcel_description}
                      </p>

                      <p>
                        <strong>Weight:</strong>{" "}
                        {parcel.parcel_weight} kg
                      </p>

                      <p>
                        <strong>Delivery Date:</strong>{" "}
                        {parcel.preferred_delivery_date ||
                          "Not specified"}
                      </p>

                      {parcel.driver_vehicle_model && (
                        <p>
                          <strong>Vehicle:</strong>{" "}
                          {parcel.driver_vehicle_model} (
                          {parcel.driver_vehicle_type})
                        </p>
                      )}

                      {parcel.driver_vehicle_number && (
                        <p>
                          <strong>Vehicle Number:</strong>{" "}
                          {parcel.driver_vehicle_number}
                        </p>
                      )}

                      <p>
                        <strong>Driver:</strong>{" "}
                        {parcel.driver_name || "Not assigned yet"}
                      </p>

                      <p>
                        <strong>Parcel Status:</strong>{" "}
                        <span
                          className={`booking-status ${parcel.status}`}
                        >
                          {(parcel.status || "pending")
                            .replace("_", " ")
                            .toUpperCase()}
                        </span>
                      </p>

                      <p>
                        <strong>Delivery Cost:</strong>{" "}
                        {parcel.delivery_cost
                          ? `₹${parcel.delivery_cost}`
                          : "Not confirmed yet"}
                      </p>

                      {parcel.matched_ride && (
                        <p>
                          <strong>Matched Ride ID:</strong>{" "}
                          {parcel.matched_ride}
                        </p>
                      )}

                      {parcel.status === "delivered" && (
                        <p>
                          <strong>Delivery:</strong>{" "}
                          Completed successfully!
                        </p>
                      )}

                      {/* Parcel Delivery Progress Tracker */}
                      <div className="parcel-progress">
                        <h4>Delivery Progress</h4>

                        {[
                          { status: "accepted", label: "Accepted" },
                          { status: "picked_up", label: "Picked Up" },
                          { status: "in_transit", label: "In Transit" },
                          { status: "delivered", label: "Delivered" },
                        ].map((step, index) => {
                          const statusOrder = [
                            "pending",
                            "accepted",
                            "picked_up",
                            "in_transit",
                            "delivered",
                          ];

                          const currentIndex = statusOrder.indexOf(
                            parcel.status
                          );

                          const completed =
                            currentIndex >= index + 1;

                          return (
                            <p key={step.status}>
                              <span
                                style={{
                                  color: completed
                                    ? "#22C55E"
                                    : "#999",
                                  fontWeight: "bold",
                                }}
                              >
                                {completed ? "✓" : "○"} {step.label}
                              </span>
                            </p>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
          </div>
        )}

        {/* MY BOOKINGS */}
        {showBookings && (
          <div className="my-rides-section">
            <h2>My Bookings</h2>

            {bookingMessage && (
              <p className="login-success">{bookingMessage}</p>
            )}

            {bookingError && (
              <p className="login-error">{bookingError}</p>
            )}

            <button
              onClick={() => {
                setShowBookings(false);
                setBookingMessage("");
                setBookingError("");
              }}
            >
              Back to Dashboard
            </button>

            {bookingsLoading && <p>Loading bookings...</p>}

            {!bookingsLoading && myBookings.length === 0 && (
              <p>You have not booked any rides yet.</p>
            )}

            {!bookingsLoading && myBookings.length > 0 && (
              <div className="my-rides-list">
                {myBookings.map((booking) => (
                  <div className="my-ride-card" key={booking.id}>
                    <h3>Booking #{booking.id}</h3>

                    <p>
                      <strong>Seats Booked:</strong>{" "}
                      {booking.seats_booked}
                    </p>

                    <p>
                      <strong>Total Shared Fare:</strong>{" "}
                      ₹{booking.total_price}
                    </p>

                    <p>
                      <strong>Booking Date:</strong>{" "}
                      {new Date(
                        booking.created_at
                      ).toLocaleDateString()}
                    </p>

                    <p>
                      <strong>Status:</strong>{" "}
                      <span
                        className={`booking-status ${booking.status}`}
                      >
                        {booking.status.toUpperCase()}
                      </span>
                    </p>

                    {booking.status === "accepted" && (
                      <>
                        <button
                          onClick={() =>
                            setTrackingRideId(
                              trackingRideId === booking.ride
                                ? null
                                : booking.ride
                            )
                          }
                        >
                          {trackingRideId === booking.ride
                            ? "Close Tracking"
                            : "Track Ride"}
                        </button>

                        {trackingRideId === booking.ride && (
                          <LiveRideTracking
                            rideId={booking.ride}
                            token={token}
                            mode="passenger"
                          />
                        )}
                      </>
                    )}

                    {(booking.status === "pending" ||
                      booking.status === "accepted") && (
                      <button
                        className="reject-booking-btn"
                        onClick={() =>
                          handleCancelBooking(booking.id)
                        }
                      >
                        Cancel Booking
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SOS ALERT HISTORY */}
        {showSOSHistory && (
          <div className="my-rides-section">
            <h2>Emergency SOS History</h2>

            <button
              onClick={() => {
                setShowSOSHistory(false);
                setSosHistoryError("");
              }}
            >
              Back to Dashboard
            </button>

            {sosHistoryLoading && (
              <p>Loading SOS history...</p>
            )}

            {sosHistoryError && (
              <p className="login-error">{sosHistoryError}</p>
            )}

            {!sosHistoryLoading &&
              !sosHistoryError &&
              sosAlerts.length === 0 && (
                <p>No emergency alerts found.</p>
              )}

            {!sosHistoryLoading &&
              !sosHistoryError &&
              sosAlerts.length > 0 && (
                <div className="my-rides-list">
                  {sosAlerts.map((alert) => (
                    <div className="my-ride-card" key={alert.id}>
                      <h3>🚨 Alert #{alert.id}</h3>

                      <p>
                        <strong>Message:</strong>{" "}
                        {alert.message ||
                          "Emergency assistance required."}
                      </p>

                      <p>
                        <strong>Date:</strong>{" "}
                        {new Date(
                          alert.created_at
                        ).toLocaleString()}
                      </p>

                      <p>
                        <strong>Ride:</strong>{" "}
                        {alert.ride_details || "Not linked to a ride"}
                      </p>

                      <p>
                        <strong>Status:</strong>{" "}
                        <span
                          className={`booking-status ${alert.status}`}
                        >
                          {alert.status.toUpperCase()}
                        </span>
                      </p>
                    </div>
                  ))}
                </div>
              )}
          </div>
        )}

        {/* EMERGENCY CONTACTS */}
        {showContacts && (
          <div className="my-rides-section">
            <h2>📞 Emergency Contacts</h2>

            <button
              type="button"
              onClick={() => {
                setShowContacts(false);
                setContactMessage("");
                setContactError("");
              }}
            >
              Back to Dashboard
            </button>

            <form
              onSubmit={handleAddContact}
              className="contact-form"
            >
              <input
                type="text"
                placeholder="Contact Name"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                required
              />

              <input
                type="tel"
                placeholder="Phone Number"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                required
              />

              <input
                type="text"
                placeholder="Relationship (Example: Father)"
                value={contactRelationship}
                onChange={(e) =>
                  setContactRelationship(e.target.value)
                }
                required
              />

              <button type="submit">Add Contact</button>
            </form>

            {contactMessage && (
              <p className="login-success">{contactMessage}</p>
            )}

            {contactError && (
              <p className="login-error">{contactError}</p>
            )}

            <h3>Saved Contacts</h3>

            {contactsLoading ? (
              <p>Loading contacts...</p>
            ) : contacts.length === 0 ? (
              <p>No emergency contacts added yet.</p>
            ) : (
              <div className="my-rides-list">
                {contacts.map((contact) => (
                  <div
                    className="my-ride-card contact-card"
                    key={contact.id}
                  >
                    <h3>{contact.name}</h3>

                    <p>
                      <strong>Phone:</strong> {contact.phone}
                    </p>

                    <p>
                      <strong>Relationship:</strong>{" "}
                      {contact.relationship}
                    </p>

                    <button
                      type="button"
                      className="reject-booking-btn"
                      onClick={() =>
                        handleDeleteContact(contact.id)
                      }
                    >
                      Delete Contact
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

export default PassengerDashboard;




