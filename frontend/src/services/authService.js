import api from "./api";

export async function loginUser(credentials) {
  const response = await api.post("/auth/login", credentials);
  return response.data;
}

export async function registerUser(userData) {
  // Never send a role from public registration; backend enforces "patient".
  const { name, email, password, phone } = userData;
  const response = await api.post("/auth/register", {
    name,
    email,
    password,
    phone,
  });
  return response.data;
}
