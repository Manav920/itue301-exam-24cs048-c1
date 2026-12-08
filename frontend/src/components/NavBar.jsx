import { Link, NavLink } from "react-router-dom";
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
  return (
    <header className="navbar">
      <Link to="/book" className="navbar-brand">
        MediSlot
      </Link>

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
      </nav>
    </header>
  );
}

export default NavBar;
