import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getHomePath } from "../utils/getHomePath";
import "./NavBar.css";

// Navigation links and the roles that may see each one.
const navLinks = [
  { path: "/book", label: "Book Appointment", roles: ["patient"] },
  { path: "/my-appointments", label: "My Appointments", roles: ["patient"] },
  { path: "/doctor", label: "Doctor Dashboard", roles: ["doctor"] },
  { path: "/admin", label: "Admin Dashboard", roles: ["admin"] },
];

// Reusable top navigation bar.
// NavLink adds the "active" class to the link that matches the current URL.
function NavBar() {
  const { user, role, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  // Only show the links this user's role is allowed to open.
  const visibleLinks = navLinks.filter((link) => link.roles.includes(role));

  function handleLogout() {
    logout();
    navigate("/", { replace: true });
  }

  return (
    <header className="navbar">
      <Link to={isAuthenticated ? getHomePath(role) : "/"} className="navbar-brand">
        MediSlot
      </Link>

      {/* Links and logout are only shown to logged-in users */}
      {isAuthenticated && (
        <nav className="navbar-links">
          {visibleLinks.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              className={({ isActive }) =>
                isActive ? "navbar-link active" : "navbar-link"
              }
            >
              {link.label}
            </NavLink>
          ))}

          <span className="navbar-user">
            {user?.name} ({role})
          </span>
          <button className="navbar-logout" onClick={handleLogout}>
            Logout
          </button>
        </nav>
      )}
    </header>
  );
}

export default NavBar;
