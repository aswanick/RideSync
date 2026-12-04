
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./Login.css";

function Login() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    username: "",
    password: "",
  });

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  
const handleSubmit = async (e) => {
  e.preventDefault();

  setMessage("");
  setError("");
  setLoading(true);

  try {
    const response = await fetch(
      `${import.meta.env.VITE_API_URL}/api/users/login/`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      }
    );

    const data = await response.json();

    if (response.ok) {
  // Save JWT tokens
  localStorage.setItem("access", data.access);
  localStorage.setItem("refresh", data.refresh);

  // Save logged-in user details
  localStorage.setItem("user", JSON.stringify(data.user));

  // Redirect based on role
  if (data.user.role === "driver") {
    navigate("/driver-dashboard/");
  } else {
    navigate("/passenger-dashboard/");
  }
}else {
      setError(
        typeof data === "object"
          ? Object.entries(data)
              .map(([key, value]) =>
                `${key}: ${Array.isArray(value) ? value.join(", ") : value}`
              )
              .join(" | ")
          : "Invalid username or password."
      );
    }

  } catch (err) {
    setError("Unable to connect to the server. Please try again.");
  } finally {
    setLoading(false);
  }
};

  return (
    <div className="login-page">

      <div className="login-card">

        <Link to="/" className="login-back-home">
          ← Back to Home
        </Link>

        <div className="login-logo">
          Ride<span>Sync</span>
        </div>

        <h1>Welcome Back!</h1>

        <p className="login-subtitle">
          Sign in to continue your smarter journey.
        </p>

        {message && (
          <p className="login-success">{message}</p>
        )}

        {error && (
          <p className="login-error">{error}</p>
        )}

        <form onSubmit={handleSubmit}>

          <label>Username</label>

          <input
            type="text"
            name="username"
            placeholder="Enter your username"
            value={formData.username}
            onChange={handleChange}
            required
          />

          <label>Password</label>

          <input
            type="password"
            name="password"
            placeholder="Enter your password"
            value={formData.password}
            onChange={handleChange}
            required
          />

          <button
            type="submit"
            className="login-submit"
            disabled={loading}
          >
            {loading ? "Logging in..." : "Login"}
          </button>

        </form>

        <p className="login-register-text">
          Don't have an account?{" "}
          <Link to="/register/">Create Account</Link>
        </p>

      </div>

    </div>
  );
}

export default Login;
