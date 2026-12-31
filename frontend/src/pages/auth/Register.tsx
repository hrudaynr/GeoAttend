import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";

import {
  Navigation,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  GraduationCap,
  Building2,
  ShieldCheck,
  IdCard,
} from "lucide-react";

import { registerUser } from "../../services/authService";

export default function Register() {
  const navigate = useNavigate();

  const [role, setRole] = useState<"student" | "organizer">("student");
  const [showPassword, setShowPassword] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [usn, setUsn] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleRegister = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (role === "student" && !usn.trim()) {
      setError("Please enter your University Seat Number (USN).");
      return;
    }

    setLoading(true);

    try {
      const response = await registerUser({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        role,
        ...(role === "student" && { usn: usn.trim().toUpperCase() }),
      });

      setSuccess(response.message || "Registration successful!");

      setTimeout(() => {
        navigate(
          role === "student"
            ? "/student/dashboard"
            : "/organizer/dashboard"
        );
      }, 1000);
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
        <div className="auth-heading">
          <div className="auth-badge">
            <ShieldCheck size={14} /> JOIN GEOATTEND
          </div>

          <h1>
            Create your <span className="gradient-text">account.</span>
          </h1>

          <p>Get started with smarter workshop attendance.</p>
        </div>

        <div className="role-selector">
          <button
            type="button"
            className={
              role === "student" ? "role-option active" : "role-option"
            }
            onClick={() => setRole("student")}
          >
            <GraduationCap size={19} />
            Student
          </button>

          <button
            type="button"
            className={
              role === "organizer" ? "role-option active" : "role-option"
            }
            onClick={() => setRole("organizer")}
          >
            <Building2 size={19} />
            Organizer
          </button>
        </div>

        <p className="text-sm text-gray-400 mb-5">
          Already have an account? Use the same email and password to add
          another role to your account.
        </p>

        <form className="auth-form" onSubmit={handleRegister}>
          <label>Full name</label>

          <div className="input-wrapper">
            <User size={18} />

            <input
              type="text"
              placeholder="Enter your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <label>Email address</label>

          <div className="input-wrapper">
            <Mail size={18} />

            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          {/* USN - Students only */}
          {role === "student" && (
            <>
              <label>University Seat Number (USN)</label>

              <div className="input-wrapper">
                <IdCard size={18} />

                <input
                  type="text"
                  placeholder="Enter your USN"
                  value={usn}
                  onChange={(e) => setUsn(e.target.value.toUpperCase())}
                  style={{ textTransform: "uppercase" }}
                  autoCapitalize="characters"
                  autoComplete="off"
                  required
                />
              </div>

              <p className="text-xs text-gray-500 -mt-2 mb-2">
                Enter your official college USN. It will be used in attendance
                reports.
              </p>
            </>
          )}

          <label>Password</label>

          <div className="input-wrapper">
            <Lock size={18} />

            <input
              type={showPassword ? "text" : "password"}
              placeholder="Enter or create a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />

            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
              aria-label="Toggle password visibility"
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>

          {error && (
            <p className="auth-error" role="alert">
              {error}
            </p>
          )}

          {success && (
            <p className="text-green-400 text-sm mt-3" role="status">
              {success}
            </p>
          )}

          <button
            className="auth-submit"
            type="submit"
            disabled={loading}
          >
            {loading ? (
              "Processing..."
            ) : (
              <>
                Continue as {role === "student" ? "Student" : "Organizer"}
                <ArrowRight size={18} />
              </>
            )}
          </button>
        </form>

        <p className="auth-switch">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>

      <div className="auth-footer">
        <ShieldCheck size={14} />
        Your information is protected and securely managed.
      </div>
    </div>
  );
}