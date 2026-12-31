import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import axios from "axios";

import {
  Navigation,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  GraduationCap,
  Building2,
  ShieldCheck,
} from "lucide-react";

import { loginUser } from "../../services/authService";

export default function Login() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [role, setRole] = useState<"student" | "organizer">(
    searchParams.get("role") === "organizer" ? "organizer" : "student"
  );

  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setLoading(true);

    try {
      const response = await loginUser({
        email: email.trim().toLowerCase(),
        password,
        role,
      });

      // SAVE AUTHENTICATION TOKEN
      if (response.token) {
        localStorage.setItem("geoattend_token", response.token);
      }

      // SAVE USER DETAILS
      if (response.user) {
        localStorage.setItem(
          "geoattend_user",
          JSON.stringify(response.user)
        );
      }

      // STUDENT LOGIN
      if (role === "student") {
        const requiresUSN =
          response.requiresUSN || !response.user?.usn;

        if (requiresUSN) {
          // Existing student without USN
          navigate("/student/profile", { replace: true });
          return;
        }

        // Student with USN
        navigate("/student/dashboard", { replace: true });
        return;
      }

      // ORGANIZER LOGIN
      navigate("/organizer/dashboard", { replace: true });

    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        setError(
          err.response?.data?.message ||
            "Unable to connect to the server. Please try again."
        );
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-glow" />

      <Link to="/" className="auth-brand">
        <div className="auth-brand-icon">
          <Navigation size={21} />
        </div>

        <span>
          Geo<span className="gradient-text">Attend</span>
        </span>
      </Link>

      <div className="auth-container">

        {/* HEADING */}
        <div className="auth-heading">
          <div className="auth-badge">
            <ShieldCheck size={14} />
            SECURE ACCESS
          </div>

          <h1>
            Welcome <span className="gradient-text">back.</span>
          </h1>

          <p>
            Sign in to continue your GeoAttend experience.
          </p>
        </div>

        {/* ROLE SELECTOR */}
        <div className="role-selector">
          <button
            type="button"
            className={
              role === "student"
                ? "role-option active"
                : "role-option"
            }
            onClick={() => {
              setRole("student");
              setError("");
            }}
          >
            <GraduationCap size={19} />
            Student
          </button>

          <button
            type="button"
            className={
              role === "organizer"
                ? "role-option active"
                : "role-option"
            }
            onClick={() => {
              setRole("organizer");
              setError("");
            }}
          >
            <Building2 size={19} />
            Organizer
          </button>
        </div>

        {/* LOGIN FORM */}
        <form className="auth-form" onSubmit={handleLogin}>

          {/* EMAIL */}
          <label>Email address</label>

          <div className="input-wrapper">
            <Mail size={18} />

            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
          </div>

          {/* PASSWORD */}
          <div className="password-label">
            <label>Password</label>

            <Link to="/forgot-password">
              Forgot password?
            </Link>
          </div>

          <div className="input-wrapper">
            <Lock size={18} />

            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
              aria-label="Toggle password visibility"
            >
              {showPassword ? (
                <EyeOff size={18} />
              ) : (
                <Eye size={18} />
              )}
            </button>
          </div>

          {/* USN NOTICE */}
          {role === "student" && (
            <p className="text-xs text-gray-400 mt-2">
              Students must complete their profile with a valid USN
              before accessing workshop attendance.
            </p>
          )}

          {/* ERROR */}
          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          {/* SUBMIT */}
          <button
            className="auth-submit"
            type="submit"
            disabled={loading}
          >
            {loading ? (
              "Signing in..."
            ) : (
              <>
                Sign In
                <ArrowRight size={18} />
              </>
            )}
          </button>

        </form>

        {/* REGISTER */}
        <div className="auth-divider">
          <span>NEW TO GEOATTEND?</span>
        </div>

        <p className="auth-switch">
          Don't have an account?{" "}
          <Link to="/register">Create account</Link>
        </p>

      </div>

      {/* FOOTER */}
      <div className="auth-footer">
        <ShieldCheck size={14} />
        Your information is protected and securely managed.
      </div>
    </div>
  );
}