import api from "./api";

export async function bookAppointment(payload) {
  const response = await api.post("/appointments", payload);
  return response.data;
}

export async function fetchMyAppointments() {
  const response = await api.get("/appointments/my");
  return response.data;
}

export async function cancelAppointment(appointmentId) {
  const response = await api.patch(`/appointments/${appointmentId}/cancel`);
  return response.data;
}

export async function fetchDoctorAppointments() {
  const response = await api.get("/appointments/doctor");
  return response.data;
}

export async function updateAppointmentStatus(appointmentId, status) {
  const response = await api.patch(`/appointments/${appointmentId}/status`, {
    status,
  });
  return response.data;
}
