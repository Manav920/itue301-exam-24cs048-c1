import { Navigate, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getHomePath } from "../utils/getHomePath";

// ---------------------------------------------------------------------------
// TEMPORARY FRONTEND-ONLY LOGIN (for testing the auth architecture only).
// These users and the token are NOT real and are NOT checked by any server.
// This block will be removed when the real login form calls
// POST /api/v1/auth/login and receives a real JWT from the backend.
// ---------------------------------------------------------------------------
const TEMP_TOKEN = "temporary-frontend-only-token";
const TEMP_USERS = [
  { name: "Test Patient", email: "patient@test.local", role: "patient" },
  { name: "Test Doctor", email: "doctor@test.local", role: "doctor" },
  { name: "Test Admin", email: "admin@test.local", role: "admin" },
];

function LoginPage() {
  const { token, role, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Already logged in: go straight to this role's home page.
  if (token) {
    return <Navigate to={getHomePath(role)} replace />;
  }

  function handleTempLogin(user) {
    login(user, TEMP_TOKEN);
    // Go to the page the user tried to open (saved by ProtectedRoute),
    // otherwise to the home page for their role. If that page is not allowed
    // for this role, ProtectedRoute redirects again.
    const redirectTo = location.state?.from || getHomePath(user.role);
    navigate(redirectTo, { replace: true });
  }

  return (
    <main className="login-wrapper">
      <div className="login-card">
        <h1>MediSlot</h1>
        <h2>Clinic Appointment Portal</h2>
        <p className="page-subtitle">
          Sign in to manage appointments, consultations, and clinic schedules.
        </p>

        <section className="temp-login">
          <p>
            <strong>Temporary test login (frontend only)</strong> – no backend
            check yet. Real login form will connect in Task 5.
          </p>
          <div className="temp-login-actions">
            {TEMP_USERS.map((user) => (
              <button
                key={user.role}
                className="btn-primary"
                onClick={() => handleTempLogin(user)}
              >
                Log in as {user.role}
              </button>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

export default LoginPage;
