
import { useEffect, useState } from "react";
import "./Dashboard.css";
import LiveRideTracking from "./LiveRideTracking";

const API = `${import.meta.env.VITE_API_URL}/api`;

// Automatic JWT token refresh
const apiFetch = async (url, options = {}) => {
  let accessToken = localStorage.getItem("access");

  const sendRequest = (currentToken) => {
    return fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        Authorization: `Bearer ${currentToken}`,
      },
    });
  };

  if (!accessToken) {
    localStorage.removeItem("user");
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    window.location.href = "/login/";
    throw new Error("Please log in again.");
  }

  let response = await sendRequest(accessToken);

  if (response.status === 401) {
    const refreshToken = localStorage.getItem("refresh");

    if (!refreshToken) {
      localStorage.removeItem("user");
      localStorage.removeItem("access");
      localStorage.removeItem("refresh");
      window.location.href = "/login/";
      return response;
    }

    const refreshResponse = await fetch(
      `${API}/users/token/refresh/`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          refresh: refreshToken,
        }),
      }
    );

    if (refreshResponse.ok) {
      const refreshData = await refreshResponse.json();

      accessToken = refreshData.access;
      localStorage.setItem("access", accessToken);

      if (refreshData.refresh) {
        localStorage.setItem("refresh", refreshData.refresh);
      }

      response = await sendRequest(accessToken);
    } else {
      localStorage.removeItem("user");
      localStorage.removeItem("access");
      localStorage.removeItem("refresh");
      window.location.href = "/login/";
      return refreshResponse;
    }
  }

  return response;
};

function DriverDashboard() {
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const token = localStorage.getItem("access");

  const [showForm, setShowForm] = useState(false);
  const [showRides, setShowRides] = useState(false);
  const [showRequests, setShowRequests] = useState(false);
  const [showParcelRequests, setShowParcelRequests] = useState(false);
  const [showParcelHistory, setShowParcelHistory] = useState(false);

  const [trackingRideId, setTrackingRideId] = useState(null);

  const [rides, setRides] = useState([]);
  const [bookingRequests, setBookingRequests] = useState([]);
  const [parcelRequests, setParcelRequests] = useState([]);
  const [parcelHistory, setParcelHistory] = useState([]);

  const [historyLoading, setHistoryLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [requestLoading, setRequestLoading] = useState(false);
  const [parcelLoading, setParcelLoading] = useState(false);

  const [updatingBooking, setUpdatingBooking] = useState(null);
  const [updatingParcel, setUpdatingParcel] = useState(null);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const initialFormData = {
    vehicle_type: "car",
    pickup_location: "",
    destination: "",
    ride_date: "",
    departure_time: "",
    available_seats: "",
    total_trip_cost: "",
    description: "",
    is_recurring: false,
    recurring_days: [],
    recurring_until: "",
  };

  const [formData, setFormData] = useState(initialFormData);

  // Organization ride settings
  const [rideVisibility, setRideVisibility] = useState("public");
  const [myOrganization, setMyOrganization] = useState(null);
  const [organizationLoading, setOrganizationLoading] = useState(false);

  // Logout
  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    window.location.href = "/login/";
  };

  // Form changes
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Recurring ride toggle
  const handleRecurringToggle = (e) => {
    setFormData((prev) => ({
      ...prev,
      is_recurring: e.target.checked,
      recurring_days: [],
      recurring_until: "",
    }));
  };

  // Recurring days
  const handleDayChange = (e) => {
    const day = e.target.value;

    setFormData((prev) => ({
      ...prev,
      recurring_days: e.target.checked
        ? [...prev.recurring_days, day]
        : prev.recurring_days.filter((d) => d !== day),
    }));
  };

  // Load driver's rides
  const fetchMyRides = async () => {
    try {
      const response = await apiFetch(
        `${API}/rides/my-rides/`
      );

      const data = await response.json();

      if (response.ok) {
        setRides(Array.isArray(data) ? data : data.results || []);
      } else {
        setError("Unable to load your rides.");
      }
    } catch (err) {
      setError("Unable to connect to the server.");
    }
  };

  // Load driver's organization
  const fetchMyOrganization = async () => {
    setOrganizationLoading(true);

    try {
      const response = await apiFetch(
        `${API}/organizations/my-organization/`
      );

      const data = await response.json();

      if (response.ok) {
        const organizations = Array.isArray(data)
          ? data
          : data.results || [];

        setMyOrganization(organizations[0] || null);
      } else {
        setError("Unable to load your organization.");
      }
    } catch (err) {
      setError("Unable to connect to the server.");
    } finally {
      setOrganizationLoading(false);
    }
  };

  // Load booking requests
  const fetchBookingRequests = async () => {
    setRequestLoading(true);
    setError("");

    try {
      const response = await apiFetch(
        `${API}/bookings/requests/`
      );

      const data = await response.json();

      if (response.ok) {
        setBookingRequests(
          Array.isArray(data)
            ? data
            : data.results || data.booking_requests || []
        );
      } else {
        setError("Unable to load booking requests.");
      }
    } catch (err) {
      setError("Unable to connect to the server.");
    } finally {
      setRequestLoading(false);
    }
  };

  // Load parcel delivery requests
  const fetchParcelRequests = async () => {
    setParcelLoading(true);
    setError("");

    try {
      const response = await apiFetch(
        `${API}/bookings/parcels/driver-requests/`
      );

      const data = await response.json();

      if (response.ok) {
        setParcelRequests(data.parcel_requests || []);
      } else {
        setError(
          data.detail || "Unable to load parcel requests."
        );
      }
    } catch (err) {
      setError("Unable to connect to the server.");
    } finally {
      setParcelLoading(false);
    }
  };

  // Accept or reject parcel request
  const handleParcelStatus = async (
    parcelId,
    newStatus,
    rideId = null
  ) => {
    setUpdatingParcel(parcelId);
    setError("");
    setMessage("");

    try {
      const response = await apiFetch(
        `${API}/bookings/parcels/${parcelId}/status/`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: newStatus,
            ...(rideId !== null && { ride_id: rideId }),
          }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        setMessage(
          data.message || "Parcel request updated successfully."
        );

        await fetchParcelRequests();
      } else {
        setError(
          data.detail ||
          data.error ||
          "Unable to update parcel request."
        );
      }
    } catch (err) {
      setError("Unable to connect to the server.");
    } finally {
      setUpdatingParcel(null);
    }
  };

  // Load driver's parcel history
  const fetchParcelHistory = async () => {
    setHistoryLoading(true);
    setError("");

    try {
      const response = await apiFetch(
        `${API}/bookings/parcels/driver-history/`
      );

      const data = await response.json();

      if (response.ok) {
        setParcelHistory(data.parcel_history || []);
      } else {
        setError(data.detail || "Unable to load parcel history.");
      }
    } catch (err) {
      setError("Unable to connect to the server.");
    } finally {
      setHistoryLoading(false);
    }
  };

  // Update parcel delivery progress
  const handleParcelDeliveryStatus = async (parcelId, newStatus) => {
    setUpdatingParcel(parcelId);
    setError("");
    setMessage("");

    try {
      const response = await apiFetch(
        `${API}/bookings/parcels/${parcelId}/status/`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: newStatus,
          }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        setMessage(
          data.message || "Parcel status updated successfully."
        );

        await fetchParcelHistory();
      } else {
        setError(
          data.detail || "Unable to update parcel status."
        );
      }
    } catch (err) {
      setError("Unable to connect to the server.");
    } finally {
      setUpdatingParcel(null);
    }
  };

  // Load rides when dashboard opens
  useEffect(() => {
    if (token) {
      fetchMyRides();
    }
  }, []);

  // Submit a new ride
  const handleSubmit = async (e) => {
    e.preventDefault();

    setMessage("");
    setError("");
    setLoading(true);

    try {
      const response = await apiFetch(
        `${API}/rides/`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            ...formData,

            ride_visibility: rideVisibility,

            organization:
              rideVisibility === "organization"
                ? myOrganization?.id
                : null,

            available_seats: Number(formData.available_seats),

            total_trip_cost: Number(formData.total_trip_cost),

            recurring_days: formData.is_recurring
              ? formData.recurring_days
              : [],

            recurring_until: formData.is_recurring
              ? formData.recurring_until
              : null,
          }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        setMessage("Ride posted successfully!");

        setFormData(initialFormData);

        setShowForm(false);
        setShowRides(true);
        setShowRequests(false);
        setShowParcelRequests(false);

        await fetchMyRides();
      } else {
        setError(
          typeof data === "object"
            ? Object.entries(data)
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
            : "Unable to post ride."
        );
      }
    } catch (err) {
      setError("Unable to connect to the server.");
    } finally {
      setLoading(false);
    }
  };

  // Accept or reject passenger booking
  const handleBookingStatus = async (bookingId, newStatus) => {
    setUpdatingBooking(bookingId);
    setMessage("");
    setError("");

    try {
      const response = await apiFetch(
        `${API}/bookings/${bookingId}/status/`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            status: newStatus,
          }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        setMessage(`Booking ${newStatus} successfully!`);

        await fetchBookingRequests();
        await fetchMyRides();
      } else {
        setError(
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
      setError("Unable to connect to the server.");
    } finally {
      setUpdatingBooking(null);
    }
  };

  return (
    <div className="dashboard-page">
      <nav className="dashboard-nav">
        <h2>RideSync</h2>
        <button onClick={handleLogout}>Logout</button>
      </nav>

      <main className="dashboard-content">
        <h1>
          Welcome, {user.first_name || user.username || "Driver"}!
        </h1>

        <p>Manage your rides and connect with passengers.</p>

        {message && <p className="login-success">{message}</p>}
        {error && <p className="login-error">{error}</p>}

        {/* Dashboard Cards */}
        <div className="dashboard-cards">

          {/* Offer a Ride */}
          <div className="dashboard-card">
            <h3>Offer a Ride</h3>
            <p>Create a car or bike ride and share your available seats.</p>

            <button
              onClick={() => {
                const next = !showForm;
                setShowForm(next);

                if (next) {
                  fetchMyOrganization();
                }

                setShowRides(false);
                setShowRequests(false);
                setShowParcelRequests(false);
                setShowParcelHistory(false);
                setError("");
                setMessage("");
              }}
            >
              {showForm ? "Close Form" : "Post a Ride"}
            </button>
          </div>

          {/* My Rides */}
          <div className="dashboard-card">
            <h3>My Rides</h3>
            <p>View and manage the rides you have posted.</p>

            <button
              onClick={() => {
                setShowRides(!showRides);
                setShowForm(false);
                setShowRequests(false);
                setShowParcelRequests(false);
                setShowParcelHistory(false);
                setError("");
                setMessage("");

                fetchMyRides();
              }}
            >
              {showRides ? "Hide Rides" : "View Rides"}
            </button>
          </div>

          {/* Booking Requests */}
          <div className="dashboard-card">
            <h3>Booking Requests</h3>
            <p>Check passenger requests for your rides.</p>

            <button
              onClick={() => {
                const next = !showRequests;

                setShowRequests(next);
                setShowForm(false);
                setShowRides(false);
                setShowParcelRequests(false);
                setShowParcelHistory(false);
                setError("");
                setMessage("");

                if (next) {
                  fetchBookingRequests();
                }
              }}
            >
              {showRequests ? "Hide Requests" : "View Requests"}
            </button>
          </div>

          {/* Parcel Delivery Requests */}
          <div className="dashboard-card">
            <h3>Parcel Delivery Requests</h3>
            <p>View and manage parcel delivery requests.</p>

            <button
              onClick={() => {
                const next = !showParcelRequests;

                setShowParcelRequests(next);
                setShowForm(false);
                setShowRides(false);
                setShowRequests(false);
                setShowParcelHistory(false);

                setError("");
                setMessage("");

                if (next) {
                  fetchParcelRequests();
                }
              }}
            >
              {showParcelRequests
                ? "Hide Parcel Requests"
                : "View Parcel Requests"}
            </button>
          </div>

          {/* Parcel History */}
          <div className="dashboard-card">
            <h3>Parcel History</h3>
            <p>View parcels you have accepted or rejected.</p>

            <button
              onClick={() => {
                setShowParcelHistory(true);
                setShowForm(false);
                setShowRides(false);
                setShowRequests(false);
                setShowParcelRequests(false);
                setError("");
                setMessage("");
                fetchParcelHistory();
              }}
            >
              View Parcel History
            </button>
          </div>

          {/* Driver Verification */}
          <div className="dashboard-card">
            <h3>Driver Verification</h3>
            <p>
              Upload your driving licence and verify your vehicle details.
            </p>

            <button
              onClick={() => {
                window.location.href = "/driver-verification/";
              }}
            >
              View Verification
            </button>
          </div>
        </div>

        {/* Organization Dashboard */}
        <div className="dashboard-card">
          <h3>Organization Dashboard</h3>

          <p>
            Register your company or college, manage members,
            and organize employee or student rides.
          </p>

          <button
            onClick={() => {
              window.location.href = "/organization-dashboard/";
            }}
          >
            Open Organization Dashboard
          </button>
        </div>

        {/* Post Ride Form */}
        {showForm && (
          <div className="ride-form-section">
            <h2>Post a New Ride</h2>

            <form onSubmit={handleSubmit} className="ride-form">
              <label>Choose Vehicle Type</label>

              <select
                name="vehicle_type"
                value={formData.vehicle_type}
                onChange={handleChange}
                required
              >
                <option value="car">Car Pooling</option>
                <option value="bike">Bike Pooling</option>
              </select>

              <label>Ride Visibility</label>

              <select
                value={rideVisibility}
                onChange={(e) => setRideVisibility(e.target.value)}
              >
                <option value="public">Public Ride</option>
                <option value="organization">Organization Only</option>
              </select>

              {rideVisibility === "organization" && (
                <div>
                  <label>Select Organization</label>

                  {organizationLoading ? (
                    <p>Loading organization...</p>
                  ) : myOrganization ? (
                    <select value={myOrganization.id} disabled>
                      <option value={myOrganization.id}>
                        {myOrganization.name}
                      </option>
                    </select>
                  ) : (
                    <p>You do not manage an organization.</p>
                  )}
                </div>
              )}

              <label>Pickup Location</label>
              <input
                type="text"
                name="pickup_location"
                placeholder="Enter pickup location"
                value={formData.pickup_location}
                onChange={handleChange}
                required
              />

              <label>Destination</label>
              <input
                type="text"
                name="destination"
                placeholder="Enter destination"
                value={formData.destination}
                onChange={handleChange}
                required
              />

              <label>Ride Date</label>
              <input
                type="date"
                name="ride_date"
                min={new Date().toISOString().split("T")[0]}
                value={formData.ride_date}
                onChange={handleChange}
                required
              />

              <label>Departure Time</label>
              <input
                type="time"
                name="departure_time"
                value={formData.departure_time}
                onChange={handleChange}
                required
              />

              <label>Available Seats</label>
              <input
                type="number"
                name="available_seats"
                placeholder="Number of seats"
                min="1"
                value={formData.available_seats}
                onChange={handleChange}
                required
              />

              <label>Total Trip Cost (₹)</label>
              <input
                type="number"
                name="total_trip_cost"
                placeholder="Enter total trip cost"
                min="1"
                step="0.01"
                value={formData.total_trip_cost}
                onChange={handleChange}
                required
              />

              <label>Description (Optional)</label>
              <textarea
                name="description"
                placeholder="Additional ride information"
                value={formData.description}
                onChange={handleChange}
              />

              {/* Recurring Ride Options */}
              <div className="recurring-section">
                <label className="recurring-toggle">
                  <input
                    type="checkbox"
                    checked={formData.is_recurring}
                    onChange={handleRecurringToggle}
                  />
                  <span>Repeat this ride</span>
                </label>

                {formData.is_recurring && (
                  <div className="recurring-options">
                    <h3>Select Recurring Days</h3>

                    <div className="recurring-days">
                      {[
                        "Monday",
                        "Tuesday",
                        "Wednesday",
                        "Thursday",
                        "Friday",
                        "Saturday",
                        "Sunday",
                      ].map((day) => (
                        <label className="recurring-day" key={day}>
                          <input
                            type="checkbox"
                            value={day}
                            checked={formData.recurring_days.includes(day)}
                            onChange={handleDayChange}
                          />
                          <span>{day}</span>
                        </label>
                      ))}
                    </div>

                    <label className="recurring-date-label">
                      Repeat Until
                    </label>

                    <input
                      className="recurring-date"
                      type="date"
                      name="recurring_until"
                      min={formData.ride_date}
                      value={formData.recurring_until}
                      onChange={handleChange}
                      required={formData.is_recurring}
                    />
                  </div>
                )}
              </div>

              <button type="submit" disabled={loading}>
                {loading ? "Posting..." : "Submit Ride"}
              </button>
            </form>
          </div>
        )}

        {/* My Rides */}
        {showRides && (
          <div className="my-rides-section">
            <h2>My Posted Rides</h2>

            {rides.length === 0 ? (
              <p>You have not posted any rides yet.</p>
            ) : (
              <div className="my-rides-list">
                {rides.map((ride) => (
                  <div className="my-ride-card" key={ride.id}>
                    <h3>
                      {ride.pickup_location} → {ride.destination}
                    </h3>

                    <p>
                      <strong>Vehicle:</strong>{" "}
                      {ride.vehicle_type === "bike"
                        ? "Bike Pooling"
                        : "Car Pooling"}
                    </p>

                    <p>
                      <strong>Ride Visibility:</strong>{" "}
                      {ride.ride_visibility === "organization"
                        ? "Organization Only"
                        : "Public Ride"}
                    </p>

                    {ride.ride_visibility === "organization" && (
                      <p>
                        <strong>Organization:</strong>{" "}
                        {ride.organization_name || "Organization"}
                      </p>
                    )}

                    <p><strong>Date:</strong> {ride.ride_date}</p>
                    <p><strong>Time:</strong> {ride.departure_time}</p>
                    <p><strong>Available Seats:</strong> {ride.available_seats}</p>
                    <p><strong>Total Trip Cost:</strong> ₹{ride.total_trip_cost}</p>

                    {ride.description && (
                      <p>
                        <strong>Description:</strong> {ride.description}
                      </p>
                    )}

                    <button
                      onClick={() =>
                        setTrackingRideId(
                          trackingRideId === ride.id ? null : ride.id
                        )
                      }
                    >
                      {trackingRideId === ride.id
                        ? "Close Tracking"
                        : "Live Ride Tracking"}
                    </button>

                    {trackingRideId === ride.id && (
                      <LiveRideTracking
                        rideId={ride.id}
                        token={localStorage.getItem("access")}
                        mode="driver"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Booking Requests */}
        {showRequests && (
          <div className="my-rides-section">
            <h2>Passenger Booking Requests</h2>

            {requestLoading && <p>Loading booking requests...</p>}

            {!requestLoading && bookingRequests.length === 0 && (
              <p>No booking requests received yet.</p>
            )}

            {!requestLoading && bookingRequests.length > 0 && (
              <div className="my-rides-list">
                {bookingRequests.map((booking) => (
                  <div className="my-ride-card" key={booking.id}>
                    <h3>Booking #{booking.id}</h3>

                    <p>
                      <strong>Passenger:</strong> {booking.passenger_name}
                    </p>

                    <p>
                      <strong>Ride:</strong> {booking.ride_details}
                    </p>

                    <p>
                      <strong>Seats Requested:</strong> {booking.seats_booked}
                    </p>

                    <p>
                      <strong>Total Price:</strong> ₹{booking.total_price}
                    </p>

                    <p>
                      <strong>Status:</strong>{" "}
                      <span className={`booking-status ${booking.status}`}>
                        {booking.status.toUpperCase()}
                      </span>
                    </p>

                    {booking.status === "pending" && (
                      <div className="booking-actions">
                        <button
                          onClick={() =>
                            handleBookingStatus(booking.id, "accepted")
                          }
                          disabled={updatingBooking === booking.id}
                        >
                          {updatingBooking === booking.id
                            ? "Updating..."
                            : "Accept"}
                        </button>

                        <button
                          className="reject-booking-btn"
                          onClick={() =>
                            handleBookingStatus(booking.id, "rejected")
                          }
                          disabled={updatingBooking === booking.id}
                        >
                          {updatingBooking === booking.id
                            ? "Updating..."
                            : "Reject"}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Parcel Delivery Requests */}
        {showParcelRequests && (
          <div className="my-rides-section">
            <h2>Parcel Delivery Requests</h2>

            {parcelLoading && <p>Loading parcel requests...</p>}

            {!parcelLoading && parcelRequests.length === 0 && (
              <p>No matching parcel delivery requests available.</p>
            )}

            {!parcelLoading && parcelRequests.length > 0 && (
              <div className="my-rides-list">
                {parcelRequests.map((parcel) => (
                  <div
                    className="my-ride-card"
                    key={`${parcel.parcel_id}-${parcel.ride_id}`}
                  >
                    <h3>Parcel #{parcel.parcel_id}</h3>

                    <p><strong>Sender:</strong> {parcel.sender_name}</p>
                    <p><strong>Parcel Pickup:</strong> {parcel.pickup_location}</p>
                    <p><strong>Parcel Destination:</strong> {parcel.destination}</p>
                    <p><strong>Description:</strong> {parcel.parcel_description}</p>
                    <p><strong>Weight:</strong> {parcel.parcel_weight} kg</p>

                    <p>
                      <strong>Delivery Date:</strong>{" "}
                      {parcel.preferred_delivery_date}
                    </p>

                    <p>
                      <strong>Your Ride:</strong> {parcel.ride_pickup} →{" "}
                      {parcel.ride_destination}
                    </p>

                    <p><strong>Departure:</strong> {parcel.departure_time}</p>

                    <p>
                      <strong>Pickup Distance:</strong>{" "}
                      {Number(parcel.pickup_distance_km).toFixed(2)} km
                    </p>

                    <p>
                      <strong>Destination Distance:</strong>{" "}
                      {Number(parcel.destination_distance_km).toFixed(2)} km
                    </p>

                    <p>
                      <strong>Estimated Delivery Cost:</strong> ₹
                      {Number(parcel.estimated_delivery_cost).toFixed(2)}
                    </p>

                    <div className="booking-actions">
                      <button
                        onClick={() =>
                          handleParcelStatus(
                            parcel.parcel_id,
                            "accepted",
                            parcel.ride_id
                          )
                        }
                        disabled={updatingParcel === parcel.parcel_id}
                      >
                        {updatingParcel === parcel.parcel_id
                          ? "Updating..."
                          : "Accept"}
                      </button>

                      <button
                        className="reject-booking-btn"
                        onClick={() =>
                          handleParcelStatus(
                            parcel.parcel_id,
                            "rejected"
                          )
                        }
                        disabled={updatingParcel === parcel.parcel_id}
                      >
                        {updatingParcel === parcel.parcel_id
                          ? "Updating..."
                          : "Reject"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Driver Parcel History */}
        {showParcelHistory && (
          <div className="my-rides-section">
            <h2>My Parcel History</h2>

            {historyLoading && <p>Loading parcel history...</p>}

            {!historyLoading && parcelHistory.length === 0 && (
              <p>No parcel history available yet.</p>
            )}

            {!historyLoading && parcelHistory.length > 0 && (
              <div className="my-rides-list">
                {parcelHistory.map((parcel) => (
                  <div className="my-ride-card" key={parcel.id}>
                    <h3>Parcel #{parcel.id}</h3>

                    <p><strong>Sender:</strong> {parcel.sender_name}</p>
                    <p><strong>Pickup:</strong> {parcel.pickup_location}</p>
                    <p><strong>Destination:</strong> {parcel.destination}</p>
                    <p><strong>Description:</strong> {parcel.parcel_description}</p>
                    <p><strong>Weight:</strong> {parcel.parcel_weight} kg</p>

                    <p>
                      <strong>Delivery Date:</strong>{" "}
                      {parcel.preferred_delivery_date}
                    </p>

                    <p>
                      <strong>Your Action:</strong>{" "}
                      <span className={`booking-status ${parcel.driver_action}`}>
                        {parcel.driver_action.toUpperCase()}
                      </span>
                    </p>

                    <p>
                      <strong>Parcel Status:</strong>{" "}
                      <span className={`booking-status ${parcel.status}`}>
                        {parcel.status.toUpperCase()}
                      </span>
                    </p>

                    <p>
                      <strong>Delivery Cost:</strong>{" "}
                      ₹{parcel.delivery_cost ?? "Not assigned"}
                    </p>

                    {parcel.matched_ride && (
                      <p>
                        <strong>Matched Ride ID:</strong> {parcel.matched_ride}
                      </p>
                    )}

                    {parcel.status === "accepted" && (
                      <button
                        onClick={() =>
                          handleParcelDeliveryStatus(parcel.id, "picked_up")
                        }
                        disabled={updatingParcel === parcel.id}
                      >
                        {updatingParcel === parcel.id
                          ? "Updating..."
                          : "Mark as Picked Up"}
                      </button>
                    )}

                    {parcel.status === "picked_up" && (
                      <button
                        onClick={() =>
                          handleParcelDeliveryStatus(parcel.id, "in_transit")
                        }
                        disabled={updatingParcel === parcel.id}
                      >
                        {updatingParcel === parcel.id
                          ? "Updating..."
                          : "Mark as In Transit"}
                      </button>
                    )}

                    {parcel.status === "in_transit" && (
                      <button
                        onClick={() =>
                          handleParcelDeliveryStatus(parcel.id, "delivered")
                        }
                        disabled={updatingParcel === parcel.id}
                      >
                        {updatingParcel === parcel.id
                          ? "Updating..."
                          : "Mark as Delivered"}
                      </button>
                    )}

                    {parcel.status === "delivered" && (
                      <p>
                        <strong>Delivery:</strong> Completed successfully!
                      </p>
                    )}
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

export default DriverDashboard;
