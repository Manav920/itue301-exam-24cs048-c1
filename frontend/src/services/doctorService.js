import api from "./api";

export async function fetchDoctors() {
  const response = await api.get("/doctors");
  return response.data;
}

export async function toggleDoctorAvailability(doctorId) {
  const response = await api.patch(`/doctors/${doctorId}`);
  return response.data;
}
