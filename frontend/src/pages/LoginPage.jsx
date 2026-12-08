import { useState } from "react";
import { Navigate, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getHomePath } from "../utils/getHomePath";
import { loginUser, registerUser } from "../services/authService";
import { getApiErrorMessage } from "../services/api";

function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [mode, setMode] = useState("login"); // "login" | "register"
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Already logged in: go straight to this role's home page.
  if (token) {
    return <Navigate to={getHomePath(role)} replace />;
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setError("");
    setSuccess("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!email.trim() || !password) {
      setError("Email and password are required.");
      return;
    }

    if (mode === "register") {
      if (!name.trim()) {
        setError("Full name is required.");
        return;
      }
      if (password.length < 6) {
        setError("Password must be at least 6 characters.");
        return;
      }
      if (phone && !/^\d{10}$/.test(phone.trim())) {
        setError("Phone must be exactly 10 digits.");
        return;
      }
    }

    setLoading(true);
    try {
      if (mode === "login") {
        const res = await loginUser({ email: email.trim(), password });
        const { user, token: jwt } = res.data;
        login(user, jwt);
        const redirectTo = location.state?.from || getHomePath(user.role);
        navigate(redirectTo, { replace: true });
      } else {
        await registerUser({
          name: name.trim(),
          email: email.trim(),
          password,
          phone: phone.trim() || undefined,
        });
        setMode("login");
        setPassword("");
        setSuccess("Registration successful. Please sign in with your credentials.");
      }
    } catch (err) {
      setError(getApiErrorMessage(err, "Authentication failed. Please try again."));
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-wrapper">
      <div className="login-card">
        <h1>MediSlot</h1>
        <h2>Clinic Appointment Portal</h2>
        <p className="page-subtitle">
          {mode === "login"
            ? "Sign in to manage appointments, consultations, and clinic schedules."
            : "Create a patient account to book and manage your appointments."}
        </p>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === "login"}
            className={mode === "login" ? "auth-tab active" : "auth-tab"}
            onClick={() => switchMode("login")}
          >
            Login
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === "register"}
            className={mode === "register" ? "auth-tab active" : "auth-tab"}
            onClick={() => switchMode("register")}
          >
            Register
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit}>
          {mode === "register" && (
            <label className="form-field">
              Full Name
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Riya Shah"
                required
              />
            </label>
          )}

          <label className="form-field">
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              required
            />
          </label>

          <label className="form-field">
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "register" ? "At least 6 characters" : "Enter password"}
              required
            />
          </label>

          {mode === "register" && (
            <label className="form-field">
              Phone (10 digits, optional)
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
              />
            </label>
          )}

          {error && <p className="alert-box error">{error}</p>}
          {success && <p className="alert-box success">{success}</p>}

          <button type="submit" className="btn-primary auth-submit" disabled={loading}>
            {loading
              ? mode === "login"
                ? "Signing in…"
                : "Creating account…"
              : mode === "login"
                ? "Sign In"
                : "Create Patient Account"}
          </button>
        </form>
      </div>
    </main>
  );
}

export default LoginPage;
