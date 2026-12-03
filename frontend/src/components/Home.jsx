
import { useNavigate } from "react-router-dom";
import "./Home.css";

function Home() {
  const navigate = useNavigate();

  return (
    <div className="ridesync">

      {/* Navbar */}
      <nav className="navbar">
        <div className="logo">
          Ride<span>Sync</span>
        </div>

        <div className="nav-links">
          <a href="#home">Home</a>
          <a href="#about">About</a>
          <a href="#features">Features</a>
          
        </div>

        <div className="nav-buttons">
          <button
            className="login-btn"
            onClick={() => navigate("/login/")}
          >
            Login
          </button>

          <button
            className="register-btn"
            onClick={() => navigate("/register/")}
          >
            Register
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="hero" id="home">
        <div className="hero-content">
          <span className="hero-tag">
            SMARTER TRAVEL. BETTER TOMORROW.
          </span>

          <h1>
            Your Journey,<br />
            <span>Shared Smarter.</span>
          </h1>

          <p>
            Connect with people travelling your way.
            Share rides, reduce travel costs and make
            every journey more sustainable with RideSync.
          </p>

          <div className="hero-buttons">
            <button
              className="primary-btn"
              onClick={() => navigate("/login/")}
            >
              Find a Ride →
            </button>

            <button
              className="secondary-btn"
              onClick={() => navigate("/login/")}
            >
              Offer a Ride
            </button>
          </div>

          <div className="hero-stats">
            <div>
              <h3>Smart</h3>
              <p>Route Matching</p>
            </div>

            <div>
              <h3>Safe</h3>
              <p>Travel Network</p>
            </div>

            <div>
              <h3>Shared</h3>
              <p>Travel Costs</p>
            </div>
          </div>
        </div>

        <div className="hero-image">
          <img src="/hero.png" alt="" />
        </div>
      </section>

      {/* Features */}
      <section className="features" id="features">
        <div className="section-heading">
          <span>WHAT WE OFFER</span>
          <h2>Travel Together, Travel Better</h2>
          <p>
            Everything you need for a smarter carpooling experience.
          </p>
        </div>

        <div className="feature-grid">
          <div className="feature-card">
            <h3>Smart Route Matching</h3>
            <p>
              Find people travelling along similar routes and destinations.
            </p>
          </div>

          <div className="feature-card">
            <h3>Easy Ride Sharing</h3>
            <p>
              Offer available seats or find a suitable ride easily.
            </p>
          </div>

          <div className="feature-card">
            <h3>Travel Safety</h3>
            <p>
              Driver verification and emergency assistance features.
            </p>
          </div>

          <div className="feature-card">
            <h3>Cost Sharing</h3>
            <p>
              Share travel expenses and reduce individual transportation costs.
            </p>
          </div>
        </div>
      </section>

      {/* About */}
      <section className="about" id="about">
        <h2>Move Together. Make a Difference.</h2>

        <p>
          RideSync connects drivers and passengers through
          intelligent ride matching, helping create convenient,
          affordable and sustainable urban mobility.
        </p>
      </section>

      {/* Footer */}
      <footer id="contact">
        <h2>RideSync</h2>
        <p>Smarter journeys begin together.</p>
        <p>© 2026 RideSync. All rights reserved.</p>
      </footer>

    </div>
  );
}

export default Home;