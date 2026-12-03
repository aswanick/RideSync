
import { useState } from "react";
import "./OrganizationDashboard.css";

function OrganizationDashboard() {
  const token = localStorage.getItem("access");
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const [formData, setFormData] = useState({
    name: "",
    organization_type: "company",
    address: "",
    email: "",
    phone: "",
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [organization, setOrganization] = useState(null);
  const [loading, setLoading] = useState(false);

  const [members, setMembers] = useState([]);
  const [membersLoading, setMembersLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const [organizationRides, setOrganizationRides] = useState([]);
const [ridesLoading, setRidesLoading] = useState(false);
const [showOrganizationRides, setShowOrganizationRides] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem("user");
    localStorage.removeItem("access");
    localStorage.removeItem("refresh");
    window.location.href = "/login/";
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // Register organization
  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    setLoading(true);

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/organizations/register/",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(formData),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || JSON.stringify(data));
      }

      setOrganization(data);
      setMessage("Organization registered successfully!");

      setFormData({
        name: "",
        organization_type: "company",
        address: "",
        email: "",
        phone: "",
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // View my organization
  const fetchMyOrganization = async () => {
    setMessage("");
    setError("");

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/organizations/my-organization/",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || JSON.stringify(data));
      }

      const myOrganization = Array.isArray(data)
        ? data[0] || null
        : data;

      setOrganization(myOrganization);

      if (!myOrganization) {
        setMessage("No organization registered yet.");
      }
    } catch (err) {
      setError(err.message);
    }
  };

  // View membership requests
  const fetchMembers = async () => {
    setMessage("");
    setError("");
    setMembersLoading(true);

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/organizations/members/",
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || JSON.stringify(data));
      }

      const memberList = Array.isArray(data)
        ? data
        : data.results || [];

      setMembers(memberList);

      if (memberList.length === 0) {
        setMessage("No membership requests found.");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setMembersLoading(false);
    }
  };

  // Approve or reject membership
  const updateMembership = async (membershipId, newStatus) => {
    setError("");
    setMessage("");
    setUpdatingId(membershipId);

    try {
      const response = await fetch(
        `http://127.0.0.1:8000/api/organizations/members/${membershipId}/status/`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status: newStatus,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.detail || JSON.stringify(data));
      }

      setMembers((previousMembers) =>
        previousMembers.map((member) =>
          member.id === membershipId ? data : member
        )
      );

      setMessage(
        newStatus === "approved"
          ? "Membership approved successfully!"
          : "Membership rejected successfully!"
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setUpdatingId(null);
    }
  };

  // View organization rides
const fetchOrganizationRides = async () => {
  setError("");
  setMessage("");
  setRidesLoading(true);
  setShowOrganizationRides(true);

  try {
    const response = await fetch(
      "http://127.0.0.1:8000/api/organizations/my-organization/rides/",
      {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("access")}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || JSON.stringify(data));
    }

    const rideList = Array.isArray(data)
      ? data
      : data.results || [];

    setOrganizationRides(rideList);

  } catch (err) {
    setError(err.message);
  } finally {
    setRidesLoading(false);
  }
};

  return (
    <div className="organization-page">

      {/* Navigation */}
      <nav className="organization-nav">
        <h2>RideSync</h2>

        <div className="organization-nav-right">
          <span>
            Welcome, {user.first_name || user.username || "User"}
          </span>

          <button onClick={handleLogout}>
            Logout
          </button>
        </div>
      </nav>

      <main className="organization-content">

        {/* Page Heading */}
        <div className="organization-heading">
          <div>
            <h1>Organization Dashboard</h1>
            <p>
              Manage your company or college, members and shared rides.
            </p>
          </div>
        </div>

        {/* Messages */}
        {message && (
          <div className="organization-success">
            {message}
          </div>
        )}

        {error && (
          <div className="organization-error">
            {error}
          </div>
        )}

        {/* Dashboard Cards */}
        <div className="organization-dashboard-cards">

          <div className="organization-dashboard-card purple-card">
            <div className="organization-card-icon">🏢</div>
            <h3>My Organization</h3>
            <p>View your registered company or college details.</p>

            <button
              onClick={fetchMyOrganization}
              className="organization-card-btn"
            >
              View Organization
            </button>
          </div>

          <div className="organization-dashboard-card blue-card">
            <div className="organization-card-icon">👥</div>
            <h3>Membership Management</h3>
            <p>View, approve or reject membership requests.</p>

            <button
              onClick={fetchMembers}
              className="organization-card-btn"
              disabled={membersLoading}
            >
              {membersLoading ? "Loading..." : "View Members"}
            </button>
          </div>

          <div className="organization-dashboard-card green-card">
  <div className="organization-card-icon">🚗</div>
  <h3>Organization Rides</h3>
  <p>View rides shared by your organization members.</p>

  <button
    className="organization-card-btn"
    onClick={fetchOrganizationRides}
    disabled={ridesLoading}
  >
    {ridesLoading ? "Loading..." : "View Organization Rides"}
  </button>
</div>

        </div>

        {/* Organization Details */}
        {organization && (
          <section className="organization-section">
            <div className="organization-section-heading">
              <h2>My Organization Details</h2>
              <span
                className={`organization-verification ${
                  organization.is_verified ? "verified" : "pending"
                }`}
              >
                {organization.is_verified ? "Verified" : "Pending Verification"}
              </span>
            </div>

            <div className="organization-details-grid">
              <div>
                <span>Organization Name</span>
                <strong>{organization.name}</strong>
              </div>

              <div>
                <span>Organization Type</span>
                <strong>
                  {organization.organization_type}
                </strong>
              </div>

              <div>
                <span>Email</span>
                <strong>{organization.email}</strong>
              </div>

              <div>
                <span>Phone</span>
                <strong>{organization.phone}</strong>
              </div>

              <div className="organization-address">
                <span>Address</span>
                <strong>{organization.address}</strong>
              </div>
            </div>
          </section>
        )}

        {/* Organization Rides */}
{showOrganizationRides && (
  <section className="organization-section">
    <div className="organization-section-heading">
      <div>
        <h2>Organization Rides</h2>
        <p>Rides shared within your organization.</p>
      </div>

      <button
        className="organization-outline-btn"
        onClick={fetchOrganizationRides}
        disabled={ridesLoading}
      >
        {ridesLoading ? "Loading..." : "Refresh Rides"}
      </button>
    </div>

    {ridesLoading && (
      <p className="organization-empty">
        Loading organization rides...
      </p>
    )}

    {!ridesLoading && organizationRides.length === 0 && (
      <div className="organization-empty">
        <span>🚗</span>
        <p>No organization rides available.</p>
      </div>
    )}

    {!ridesLoading && organizationRides.length > 0 && (
      <div className="organization-members-list">
        {organizationRides.map((ride) => (
          <div className="organization-member-card" key={ride.id}>
            <div className="organization-member-info">
              <div className="organization-member-avatar">
                🚗
              </div>

              <div>
                <h3>
                  {ride.pickup_location} → {ride.destination}
                </h3>
                <p>
                  Driver: {ride.driver_name || ride.driver}
                </p>
              </div>
            </div>

            <div>
              <p><strong>Date:</strong> {ride.ride_date}</p>
              <p><strong>Time:</strong> {ride.departure_time}</p>
              <p><strong>Available Seats:</strong> {ride.available_seats}</p>
              <p><strong>Total Trip Cost:</strong> ₹{ride.total_trip_cost}</p>
              <p><strong>Visibility:</strong> Organization Only</p>
            </div>
          </div>
        ))}
      </div>
    )}
  </section>
)}

        {/* Membership Management */}
        <section className="organization-section">
          <div className="organization-section-heading">
            <div>
              <h2>Membership Requests</h2>
              <p>Manage users who want to join your organization.</p>
            </div>

            <button
              className="organization-outline-btn"
              onClick={fetchMembers}
              disabled={membersLoading}
            >
              {membersLoading ? "Loading..." : "Refresh Requests"}
            </button>
          </div>

          {membersLoading && (
            <p className="organization-empty">
              Loading membership requests...
            </p>
          )}

          {!membersLoading && members.length === 0 && (
            <div className="organization-empty">
              <span>👥</span>
              <p>No membership requests loaded.</p>
              <small>
                Click Refresh Requests to check for new requests.
              </small>
            </div>
          )}

          {!membersLoading && members.length > 0 && (
            <div className="organization-members-list">
              {members.map((member) => (
                <div className="organization-member-card" key={member.id}>

                  <div className="organization-member-info">
                    <div className="organization-member-avatar">
                      {member.user?.charAt(0)?.toUpperCase() || "U"}
                    </div>

                    <div>
                      <h3>{member.user}</h3>
                      <p>{member.organization_name}</p>
                    </div>
                  </div>

                  <div className="organization-member-actions">
                    <span
                      className={`membership-status ${member.status}`}
                    >
                      {member.status.toUpperCase()}
                    </span>

                    {member.status === "pending" && (
                      <>
                        <button
                          className="organization-approve-btn"
                          disabled={updatingId === member.id}
                          onClick={() =>
                            updateMembership(member.id, "approved")
                          }
                        >
                          {updatingId === member.id
                            ? "Updating..."
                            : "Approve"}
                        </button>

                        <button
                          className="organization-reject-btn"
                          disabled={updatingId === member.id}
                          onClick={() =>
                            updateMembership(member.id, "rejected")
                          }
                        >
                          {updatingId === member.id
                            ? "Updating..."
                            : "Reject"}
                        </button>
                      </>
                    )}
                  </div>

                </div>
              ))}
            </div>
          )}
        </section>

        {/* Register Organization */}
        <section className="organization-section">
          <div className="organization-section-heading">
            <div>
              <h2>Register Organization</h2>
              <p>
                Register your company or college with RideSync.
              </p>
            </div>
          </div>

          <form
            onSubmit={handleSubmit}
            className="organization-form"
          >

            <div className="organization-form-grid">

              <div className="organization-form-group">
                <label>Organization Name</label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter company or college name"
                  required
                />
              </div>

              <div className="organization-form-group">
                <label>Organization Type</label>
                <select
                  name="organization_type"
                  value={formData.organization_type}
                  onChange={handleChange}
                  required
                >
                  <option value="company">Company</option>
                  <option value="college">College</option>
                </select>
              </div>

              <div className="organization-form-group">
                <label>Email</label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="Enter organization email"
                  required
                />
              </div>

              <div className="organization-form-group">
                <label>Phone</label>
                <input
                  type="tel"
                  name="phone"
                  value={formData.phone}
                  onChange={handleChange}
                  placeholder="Enter phone number"
                  required
                />
              </div>

              <div className="organization-form-group organization-full-width">
                <label>Address</label>
                <textarea
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  placeholder="Enter organization address"
                  rows="3"
                  required
                />
              </div>

            </div>

            <button
              type="submit"
              className="organization-submit-btn"
              disabled={loading}
            >
              {loading ? "Registering..." : "Register Organization"}
            </button>

          </form>
        </section>

      </main>
    </div>
  );
}

export default OrganizationDashboard;

