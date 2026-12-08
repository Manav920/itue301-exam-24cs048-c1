import { useNavigate, useLocation } from "react-router-dom";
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
];

function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  function handleTempLogin(user) {
    login(user, TEMP_TOKEN);
    // Go to the page the user tried to open (saved by ProtectedRoute),
    // otherwise to the home page for their role.
    const redirectTo = location.state?.from || getHomePath(user.role);
    navigate(redirectTo, { replace: true });
  }

  return (
    <main className="container">
      <h1>MediSlot</h1>
      <h2>Login</h2>
      <p>Login form will be added here.</p>

      <section className="temp-login">
        <p>
          <strong>Temporary test login (frontend only)</strong> – no backend
          check yet.
        </p>
        {TEMP_USERS.map((user) => (
          <button key={user.role} onClick={() => handleTempLogin(user)}>
            Log in as {user.role}
          </button>
        ))}
      </section>
    </main>
  );
}

export default LoginPage;
