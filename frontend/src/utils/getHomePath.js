// The first page a user should see after logging in, based on their role.
export function getHomePath(role) {
  return role === "doctor" ? "/doctor" : "/book";
}
