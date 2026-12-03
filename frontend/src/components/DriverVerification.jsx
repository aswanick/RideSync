
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./DriverVerification.css";

function DriverVerification() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    vehicle_number: "",
    vehicle_model: "",
    vehicle_type: "car",
  });

  const [license, setLicense] = useState(null);
  const [verification, setVerification] = useState(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const token = localStorage.getItem("access");

  useEffect(() => {
    fetch("http://127.0.0.1:8000/api/users/driver-verification/", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then(async (response) => {
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.detail || "Unable to load details");
        }

        if (data.length > 0) {
          setVerification(data[0]);
        }

        setLoading(false);
      })
      .catch((error) => {
        setMessage(error.message);
        setLoading(false);
      });
  }, [token]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!license) {
      setMessage("Please upload your driving licence.");
      return;
    }

    const data = new FormData();

    data.append("driving_license", license);
    data.append("vehicle_number", formData.vehicle_number);
    data.append("vehicle_model", formData.vehicle_model);
    data.append("vehicle_type", formData.vehicle_type);

    setSubmitting(true);
    setMessage("");

    try {
      const response = await fetch(
        "http://127.0.0.1:8000/api/users/driver-verification/",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
          },
          body: data,
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(
          typeof result === "object"
            ? JSON.stringify(result)
            : "Submission failed"
        );
      }

      setVerification(result);
      setMessage("Verification details submitted successfully!");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="verification-page">
        <div className="verification-loading">
          Loading verification details...
        </div>
      </div>
    );
  }

  return (
    <div className="verification-page">
      <div className="verification-wrapper">

        <button
          className="verification-back"
          onClick={() => navigate("/driver-dashboard/")}
        >
          ← Back to Dashboard
        </button>

        <div className="verification-heading">
          <div className="verification-icon">🛡️</div>
          <h1>Driver Verification</h1>
          <p>
            Complete your driver verification to build trust
            and provide a safer RideSync experience.
          </p>
        </div>

        <div className="verification-card">

          <div className="verification-card-header">
            <div>
              <h2>
                {verification
                  ? "Verification Details"
                  : "Verify Your Vehicle"}
              </h2>
              <p>
                {verification
                  ? "Your submitted information"
                  : "Enter your driving licence and vehicle information"}
              </p>
            </div>
            <span className="verification-shield">✓</span>
          </div>

          {message && (
            <div className="verification-message">
              {message}
            </div>
          )}

          {verification ? (
            <div className="verification-details">

              <div className="verification-status-box">
                <span>Verification Status</span>
                <strong
                  className={`status-badge ${verification.status}`}
                >
                  {verification.status.toUpperCase()}
                </strong>
              </div>

              <div className="verification-info-grid">
                <div className="verification-info">
                  <span>Vehicle Registration Number</span>
                  <strong>{verification.vehicle_number}</strong>
                </div>

                <div className="verification-info">
                  <span>Vehicle Model</span>
                  <strong>{verification.vehicle_model}</strong>
                </div>

                <div className="verification-info">
                  <span>Vehicle Type</span>
                  <strong>{verification.vehicle_type}</strong>
                </div>

                <div className="verification-info">
                  <span>Submitted Date</span>
                  <strong>
                    {new Date(
                      verification.submitted_at
                    ).toLocaleString()}
                  </strong>
                </div>
              </div>

              <div className="verification-remarks">
                <span>Admin Remarks</span>
                <p>
                  {verification.admin_remarks ||
                    "No remarks yet. Please wait for admin review."}
                </p>
              </div>

            </div>
          ) : (
            <form
              className="verification-form"
              onSubmit={handleSubmit}
            >

              <div className="verification-section-title">
                <span>01</span>
                <div>
                  <h3>Driving Licence</h3>
                  <p>Upload a clear copy of your driving licence.</p>
                </div>
              </div>

              <label className="verification-upload">
                <span className="upload-icon">📄</span>
                <strong>
                  {license ? license.name : "Choose Driving Licence"}
                </strong>
                <small>Image or PDF format</small>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) =>
                    setLicense(e.target.files[0])
                  }
                  required
                />
              </label>

              <div className="verification-section-title">
                <span>02</span>
                <div>
                  <h3>Vehicle Information</h3>
                  <p>Provide your registered vehicle details.</p>
                </div>
              </div>

              <div className="verification-field">
                <label>Vehicle Registration Number</label>
                <input
                  type="text"
                  name="vehicle_number"
                  value={formData.vehicle_number}
                  onChange={handleChange}
                  placeholder="KL 13 AB 1234"
                  required
                />
              </div>

              <div className="verification-field">
                <label>Vehicle Model</label>
                <input
                  type="text"
                  name="vehicle_model"
                  value={formData.vehicle_model}
                  onChange={handleChange}
                  placeholder="e.g. Maruti Swift"
                  required
                />
              </div>

              <div className="verification-field">
                <label>Vehicle Type</label>
                <select
                  name="vehicle_type"
                  value={formData.vehicle_type}
                  onChange={handleChange}
                >
                  <option value="car">Car</option>
                  <option value="bike">Bike</option>
                  <option value="van">Van</option>
                </select>
              </div>

              <button
                type="submit"
                className="verification-submit"
                disabled={submitting}
              >
                {submitting
                  ? "Submitting..."
                  : "Submit for Verification →"}
              </button>

              <p className="verification-note">
                🔒 Your information will be reviewed by the
                RideSync administration team.
              </p>

            </form>
          )}
        </div>

        <p className="verification-footer">
          RideSync · Safe journeys, shared together.
        </p>

      </div>
    </div>
  );
}

export default DriverVerification;

