// The home page for each role (used after login and for redirects).
const HOME_PATHS = {
  patient: "/book",
  doctor: "/doctor",
  admin: "/admin",
};

// Unknown or missing role -> login page.
export function getHomePath(role) {
  return HOME_PATHS[role] || "/";
}
