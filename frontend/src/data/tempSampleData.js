// ---------------------------------------------------------------------------
// TEMPORARY SAMPLE DATA (frontend testing only).
// This file is NOT real application data. It lets us build and test the UI
// before the frontend is connected to the backend. It will be deleted when
// the pages load data from the API:
//   GET /api/v1/doctors           (doctor list)
//   GET /api/v1/appointments/my   (patient's appointments)
// Admin and doctor lists have no backend API yet (see each page's notice).
// ---------------------------------------------------------------------------

export const TEMP_DOCTORS = [
  { _id: "temp-doc-1", name: "Dr. Asha Mehta", specialization: "General Physician", consultationFee: 500, isAvailable: true },
  { _id: "temp-doc-2", name: "Dr. Rohan Shah", specialization: "Cardiologist", consultationFee: 1200, isAvailable: true },
  { _id: "temp-doc-3", name: "Dr. Neha Patel", specialization: "Dermatologist", consultationFee: 799, isAvailable: true },
  { _id: "temp-doc-4", name: "Dr. Vikram Rao", specialization: "Orthopedic", consultationFee: 900, isAvailable: false },
];

// One appointment for each status, so every badge colour can be checked.
export const TEMP_APPOINTMENTS = [
  { _id: "temp-apt-1", appointmentNo: "MS1765180800001", patientName: "Test Patient", doctorName: "Dr. Asha Mehta", specialization: "General Physician", date: "2026-12-10T00:00:00.000Z", timeSlot: "09:30", visitType: "video", status: "booked", fee: 400 },
  { _id: "temp-apt-2", appointmentNo: "MS1765180800002", patientName: "Test Patient", doctorName: "Dr. Rohan Shah", specialization: "Cardiologist", date: "2026-12-09T00:00:00.000Z", timeSlot: "11:00", visitType: "in-person", status: "checked-in", fee: 1200 },
  { _id: "temp-apt-3", appointmentNo: "MS1765180800003", patientName: "Test Patient", doctorName: "Dr. Neha Patel", specialization: "Dermatologist", date: "2026-12-08T00:00:00.000Z", timeSlot: "10:00", visitType: "video", status: "in-consultation", fee: 639 },
  { _id: "temp-apt-4", appointmentNo: "MS1765180800004", patientName: "Test Patient", doctorName: "Dr. Asha Mehta", specialization: "General Physician", date: "2026-12-01T00:00:00.000Z", timeSlot: "12:30", visitType: "in-person", status: "completed", fee: 500 },
  { _id: "temp-apt-5", appointmentNo: "MS1765180800005", patientName: "Test Patient", doctorName: "Dr. Rohan Shah", specialization: "Cardiologist", date: "2026-11-25T00:00:00.000Z", timeSlot: "09:00", visitType: "in-person", status: "cancelled", fee: 1200 },
];

// Registered users for the admin dashboard (no passwords, ever).
export const TEMP_USERS = [
  { _id: "temp-user-1", name: "Test Patient", email: "patient@test.local", phone: "9876543210", role: "patient" },
  { _id: "temp-user-2", name: "Test Doctor", email: "doctor@test.local", phone: "9988776655", role: "doctor" },
  { _id: "temp-user-3", name: "Test Admin", email: "admin@test.local", phone: "9123456780", role: "admin" },
];
