import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./NavBar.css";

// Navigation links shown in the bar. Add a new page here to add a new link.
const navLinks = [
  { path: "/book", label: "Book Appointment" },
  { path: "/my-appointments", label: "My Appointments" },
  { path: "/doctor", label: "Doctor Panel" },
];

// Reusable top navigation bar.
// NavLink adds the "active" class to the link that matches the current URL.
function NavBar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/", { replace: true });
  }

  return (
    <header className="navbar">
      <Link to={isAuthenticated ? "/book" : "/"} className="navbar-brand">
        MediSlot
      </Link>

      {/* Links and logout are only shown to logged-in users */}
      {isAuthenticated && (
        <nav className="navbar-links">
          {navLinks.map((link) => (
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

          <span className="navbar-user">{user?.name}</span>
          <button className="navbar-logout" onClick={handleLogout}>
            Logout
          </button>
        </nav>
      )}
    </header>
  );
}

export default NavBar;
