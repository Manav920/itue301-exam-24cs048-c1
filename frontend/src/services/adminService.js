import api from "./api";

export async function fetchAllUsers() {
  const response = await api.get("/admin/users");
  return response.data;
}

export async function fetchAllAppointments() {
  const response = await api.get("/admin/appointments");
  return response.data;
}
