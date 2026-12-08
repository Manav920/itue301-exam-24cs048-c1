import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Guards the routes nested inside it.
// 1. No token            -> redirect to the login page ("/"), remembering the wanted page.
// 2. Role not allowed     -> redirect to `redirectTo` (e.g. a patient opening /doctor).
// 3. Otherwise            -> render the requested page through <Outlet />.
//
// allowedRoles is optional: if it is not given, any logged-in user may enter.
function ProtectedRoute({ allowedRoles, redirectTo = "/" }) {
  const { token, role } = useAuth();
  const location = useLocation();

  if (!token) {
    return <Navigate to="/" replace state={{ from: location.pathname }} />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={redirectTo} replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
