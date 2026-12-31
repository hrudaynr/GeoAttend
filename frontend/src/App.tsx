import { motion } from "motion/react";
import { Routes, Route, Link } from "react-router-dom";
import MyRegistrations from "./pages/student/MyRegistrations";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import "./App.css";
import StudentDashboard from "./pages/dashboard/StudentDashboard";
import OrganizerDashboard from "./pages/dashboard/OrganizerDashboard";
import CreateWorkshop from "./pages/dashboard/CreateWorkshop";
import MyWorkshops from "./pages/dashboard/MyWorkshops";
import ExploreWorkshops from "./pages/dashboard/ExploreWorkshops";
import Participants from "./pages/dashboard/Participants";
import AttendanceReports from "./pages/dashboard/AttendanceReports";
import MyProfile from "./pages/dashboard/MyProfile";
import {
  ArrowRight,
  MapPin,
  ShieldCheck,
  Users,
  Clock,
  Navigation,
  Menu,
  CheckCircle2,
  Radio,
  GraduationCap,
  Building2,
  Zap,
  Globe,
  Lock,
} from "lucide-react";

const features = [
  {
    icon: MapPin,
    title: "Smart Geofencing",
    description:
      "Create virtual boundaries around workshop venues and verify attendance based on real-time location.",
  },
  {
    icon: ShieldCheck,
    title: "Proxy Prevention",
    description:
      "Ensure genuine participation with location-based verification and periodic presence checks.",
  },
  {
    icon: Radio,
    title: "Live Monitoring",
    description:
      "Monitor participant check-ins and check-outs instantly through a real-time dashboard.",
  },
  {
    icon: Clock,
    title: "Automated Records",
    description:
      "Generate accurate attendance records with timestamps and downloadable reports.",
  },
];

function App() {
  return (
    <div className="app">
      {/* NAVBAR */}
      <nav className="navbar">
        <a href="#" className="brand">
          <div className="brand-icon">
            <Navigation size={21} />
          </div>

          <span>
            Geo<span className="gradient-text">Attend</span>
          </span>
        </a>

        <div className="nav-links">
          <a href="#features">Features</a>
          <a href="#how-it-works">How it works</a>
          <a href="#about">About</a>
        </div>

        <div className="nav-actions">
          <Link to="/login" className="nav-login">
            Login
          </Link>

          <Link to="/register" className="nav-button">
            Get Started <ArrowRight size={16} />
          </Link>
        </div>

        <button className="mobile-menu" aria-label="Open menu">
          <Menu />
        </button>
      </nav>

      {/* HERO */}
      <section className="hero">
        <div className="hero-glow" />

        <motion.div
          className="hero-content"
          initial={{ opacity: 0, y: 35 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
        >
          <div className="announcement">
            <span className="announcement-dot" />
            THE FUTURE OF SMART ATTENDANCE
          </div>

          <h1>
            Attendance,
            <br />
            <span className="gradient-text">Beyond Boundaries.</span>
          </h1>

          <p className="hero-description">
            Smarter workshops. Verified participation. Real-time monitoring.
            Experience a new way of managing attendance with intelligent
            geofencing technology.
          </p>

          <div className="hero-buttons">
            <Link to="/register" className="primary-button">
              Explore GeoAttend <ArrowRight size={18} />
            </Link>

            <a href="#how-it-works" className="secondary-button">
              Discover how it works
            </a>
          </div>

          <div className="hero-trust">
            <div className="trust-item">
              <ShieldCheck size={17} />
              Location Verified
            </div>

            <div className="trust-item">
              <Zap size={17} />
              Real-time Updates
            </div>
          </div>
        </motion.div>

        {/* GEOFENCE VISUAL */}
        <motion.div
          className="hero-visual"
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, delay: 0.2 }}
        >
          <div className="map-card">
            <div className="map-top">
              <div>
                <span className="map-label">LIVE LOCATION</span>
                <h3>Workshop Zone</h3>
              </div>

              <div className="live-badge">
                <span /> LIVE
              </div>
            </div>

            <div className="map-area">
              <div className="map-grid" />

              <div className="geofence outer-ring" />
              <div className="geofence middle-ring" />
              <div className="geofence inner-ring" />

              <motion.div
                className="map-center"
                animate={{ scale: [1, 1.15, 1] }}
                transition={{ duration: 2, repeat: Infinity }}
              >
                <MapPin size={25} />
              </motion.div>

              <motion.div
                className="student-marker marker-one"
                animate={{ y: [0, -7, 0] }}
                transition={{ duration: 2.5, repeat: Infinity }}
              >
                <GraduationCap size={17} />
              </motion.div>

              <motion.div
                className="student-marker marker-two"
                animate={{ y: [0, 7, 0] }}
                transition={{ duration: 3, repeat: Infinity }}
              >
                <GraduationCap size={17} />
              </motion.div>

              <motion.div
                className="student-marker marker-three"
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 2.8, repeat: Infinity }}
              >
                <GraduationCap size={17} />
              </motion.div>

              <div className="zone-label">VERIFIED ZONE</div>
            </div>

            <div className="map-bottom">
              <div className="map-stat">
                <div className="stat-icon">
                  <Users size={17} />
                </div>

                <div>
                  <h4>128</h4>
                  <span>Participants</span>
                </div>
              </div>

              <div className="map-stat">
                <div className="stat-icon green">
                  <CheckCircle2 size={17} />
                </div>

                <div>
                  <h4>96</h4>
                  <span>Verified</span>
                </div>
              </div>
            </div>
          </div>

          <motion.div
            className="floating-card floating-top"
            animate={{ y: [0, -8, 0] }}
            transition={{ duration: 3, repeat: Infinity }}
          >
            <div className="floating-icon">
              <CheckCircle2 size={19} />
            </div>

            <div>
              <strong>Attendance Verified</strong>
              <span>Location confirmed</span>
            </div>
          </motion.div>

          <motion.div
            className="floating-card floating-bottom"
            animate={{ y: [0, 8, 0] }}
            transition={{ duration: 3.5, repeat: Infinity }}
          >
            <div className="floating-icon purple">
              <Radio size={19} />
            </div>

            <div>
              <strong>Live Monitoring</strong>
              <span>Tracking participants</span>
            </div>
          </motion.div>
        </motion.div>
      </section>

      {/* FEATURES */}
      <section className="features-section" id="features">
        <div className="section-heading">
          <span className="section-tag">WHY GEOATTEND?</span>

          <h2>
            Attendance management,
            <br />
            <span className="gradient-text">reimagined.</span>
          </h2>

          <p>
            Everything organizers need to manage workshops and verify
            participation with confidence.
          </p>
        </div>

        <div className="features-grid">
          {features.map((feature, index) => {
            const Icon = feature.icon;

            return (
              <motion.div
                className="feature-card"
                key={feature.title}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
              >
                <div className="feature-icon">
                  <Icon size={23} />
                </div>

                <h3>{feature.title}</h3>
                <p>{feature.description}</p>

                <a href="#how-it-works">
                  Learn more <ArrowRight size={15} />
                </a>
              </motion.div>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="workflow-section" id="how-it-works">
        <div className="section-heading">
          <span className="section-tag">SIMPLE WORKFLOW</span>

          <h2>
            Three steps.
            <br />
            <span className="gradient-text">Zero proxy attendance.</span>
          </h2>

          <p>From workshop creation to verified attendance.</p>
        </div>

        <div className="workflow-grid">
          <div className="workflow-card">
            <span className="step-number">01</span>

            <div className="workflow-icon">
              <Building2 size={25} />
            </div>

            <h3>Create Workshop</h3>

            <p>
              Organizers create workshops and define their venue and
              geofencing boundaries.
            </p>
          </div>

          <div className="workflow-card">
            <span className="step-number">02</span>

            <div className="workflow-icon">
              <Globe size={25} />
            </div>

            <h3>Enter the Zone</h3>

            <p>
              Students register and check in when they enter the authorized
              workshop location.
            </p>
          </div>

          <div className="workflow-card">
            <span className="step-number">03</span>

            <div className="workflow-icon">
              <CheckCircle2 size={25} />
            </div>

            <h3>Verify Attendance</h3>

            <p>
              Attendance is recorded and organizers monitor participation
              through live updates.
            </p>
          </div>
        </div>
      </section>

      {/* LOGIN / CTA */}
      <section className="cta-section" id="login">
        <div className="cta-glow" />

        <div className="cta-content">
          <span className="section-tag">GET STARTED TODAY</span>

          <h2>
            One platform.
            <br />
            <span className="gradient-text">Two powerful experiences.</span>
          </h2>

          <p>
            Whether you're organizing an event or attending a workshop,
            GeoAttend keeps everyone connected.
          </p>

          <div className="role-buttons">
            <Link to="/login?role=student" className="role-card">
              <div className="role-icon">
                <GraduationCap size={25} />
              </div>

              <div>
                <h3>I'm a Student</h3>
                <span>Discover and attend workshops</span>
              </div>

              <ArrowRight size={19} />
            </Link>

            <Link to="/login?role=organizer" className="role-card">
              <div className="role-icon organizer">
                <Building2 size={25} />
              </div>

              <div>
                <h3>I'm an Organizer</h3>
                <span>Create and manage workshops</span>
              </div>

              <ArrowRight size={19} />
            </Link>
          </div>

          <div className="privacy-note">
            <Lock size={14} />
            Your location is used for attendance verification with your
            permission.
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="footer" id="about">
        <div className="footer-brand">
          <a href="#" className="brand">
            <div className="brand-icon">
              <Navigation size={19} />
            </div>

            <span>
              Geo<span className="gradient-text">Attend</span>
            </span>
          </a>

          <p>Redefining attendance through intelligent geofencing.</p>
        </div>

        <div className="footer-bottom">
          <span>© 2026 GeoAttend. All rights reserved.</span>
          <span>Built for smarter workshops.</span>
        </div>
      </footer>
    </div>
  );
}

function AppRoutes() {
  return (
    <Routes>
      <Route
  path="/student/profile"
  element={<MyProfile />}
/>
      <Route path="/organizer/participants" element={<Participants />} />
      <Route path="/" element={<App />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/organizer/create-workshop" element={<CreateWorkshop />} />
      <Route
  path="/organizer/attendance-reports"
  element={<AttendanceReports />}
/>
      <Route
  path="/student/my-registrations"
  element={<MyRegistrations />}
/>
      <Route path="/organizer/my-workshops" element={<MyWorkshops />} />
      <Route
  path="/student/explore-workshops"
  element={<ExploreWorkshops />}
/>
      <Route
        path="/student/dashboard"
        element={<StudentDashboard />}
      />

      <Route
        path="/organizer/dashboard"
        element={<OrganizerDashboard />}
      />
    </Routes>
  );
}

export default AppRoutes;
