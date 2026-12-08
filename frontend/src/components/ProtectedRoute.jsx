import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getHomePath } from "../utils/getHomePath";

// Guards the routes nested inside it.
// 1. No token          -> redirect to the login page ("/"), remembering the wanted page.
// 2. Role not allowed  -> redirect to `redirectTo`, or to the user's own home page.
// 3. Otherwise         -> render the requested page through <Outlet />.
//
// allowedRoles is optional: if it is not given, any logged-in user may enter.
//
// NOTE: this only controls what the browser SHOWS. The role here comes from
// localStorage and could be edited by the user, so real security is enforced by
// the backend (authGuard verifies the JWT, authorize() checks the role in it).
function ProtectedRoute({ allowedRoles, redirectTo }) {
  const { token, role } = useAuth();
  const location = useLocation();

  if (!token) {
    return <Navigate to="/" replace state={{ from: location.pathname }} />;
  }

  if (allowedRoles && !allowedRoles.includes(role)) {
    return <Navigate to={redirectTo || getHomePath(role)} replace />;
  }

  return <Outlet />;
}

export default ProtectedRoute;
