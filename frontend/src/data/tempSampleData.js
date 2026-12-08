// ---------------------------------------------------------------------------
// TEMPORARY SAMPLE DATA (frontend testing only).
// This file is NOT real application data. It lets us build and test the UI
// before the backend exists. It will be deleted when the pages load data from:
//   GET /api/v1/doctors           (doctor list)
//   GET /api/v1/appointments/my   (patient's appointments)
// ---------------------------------------------------------------------------

export const TEMP_DOCTORS = [
  { _id: "temp-doc-1", name: "Dr. Asha Mehta", specialization: "General Physician", consultationFee: 500, isAvailable: true },
  { _id: "temp-doc-2", name: "Dr. Rohan Shah", specialization: "Cardiologist", consultationFee: 1200, isAvailable: true },
  { _id: "temp-doc-3", name: "Dr. Neha Patel", specialization: "Dermatologist", consultationFee: 799, isAvailable: true },
  { _id: "temp-doc-4", name: "Dr. Vikram Rao", specialization: "Orthopedic", consultationFee: 900, isAvailable: false },
];

// One appointment for each status, so every badge colour can be checked.
export const TEMP_APPOINTMENTS = [
  { _id: "temp-apt-1", appointmentNo: "MS1765180800001", doctorName: "Dr. Asha Mehta", date: "2026-12-10T00:00:00.000Z", timeSlot: "09:30", visitType: "video", status: "booked", fee: 400 },
  { _id: "temp-apt-2", appointmentNo: "MS1765180800002", doctorName: "Dr. Rohan Shah", date: "2026-12-09T00:00:00.000Z", timeSlot: "11:00", visitType: "in-person", status: "checked-in", fee: 1200 },
  { _id: "temp-apt-3", appointmentNo: "MS1765180800003", doctorName: "Dr. Neha Patel", date: "2026-12-08T00:00:00.000Z", timeSlot: "10:00", visitType: "video", status: "in-consultation", fee: 639 },
  { _id: "temp-apt-4", appointmentNo: "MS1765180800004", doctorName: "Dr. Asha Mehta", date: "2026-12-01T00:00:00.000Z", timeSlot: "12:30", visitType: "in-person", status: "completed", fee: 500 },
  { _id: "temp-apt-5", appointmentNo: "MS1765180800005", doctorName: "Dr. Rohan Shah", date: "2026-11-25T00:00:00.000Z", timeSlot: "09:00", visitType: "in-person", status: "cancelled", fee: 1200 },
];
