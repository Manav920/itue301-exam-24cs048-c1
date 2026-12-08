const Appointment = require("../models/Appointment");
const Doctor = require("../models/Doctor");
const User = require("../models/User");
const appointmentEvents = require("../events/appointmentEvents");
const {
  calculateFee,
  generateAppointmentNo,
  getNextStatus,
} = require("../services/appointmentService");

// Doctor and patient fields to include when returning appointments.
const DOCTOR_FIELDS = "name specialization";
const PATIENT_FIELDS = "name email phone";

// POST /api/v1/appointments  (patient only)
// The body was already checked by validateAppointment, and req.body.date
// is a Date at UTC midnight.
async function createAppointment(req, res) {
  const { doctorId, date, timeSlot, visitType } = req.body;

  // (a) Doctor must exist and be available.
  const doctor = await Doctor.findById(doctorId);
  if (!doctor) {
    return res.status(400).json({ success: false, message: "Doctor not found" });
  }
  if (!doctor.isAvailable) {
    return res.status(400).json({ success: false, message: "Doctor is not available for booking" });
  }

  // (b) Slot clash: same doctor, date and slot, not cancelled -> 409.
  // Cancelled appointments are ignored, so a cancelled slot can be booked again.
  const clash = await Appointment.findOne({
    doctorId,
    date,
    timeSlot,
    status: { $ne: "cancelled" },
  });
  if (clash) {
    return res.status(409).json({
      success: false,
      message: `This time slot (${timeSlot}) is already booked for this doctor`,
    });
  }

  // (c) Fee is calculated on the server; any "fee" in the request body is ignored.
  const fee = calculateFee(doctor.consultationFee, visitType);

  // (d) + (e) Unique appointment number, then save.
  const appointment = await Appointment.create({
    appointmentNo: generateAppointmentNo(),
    patientId: req.user.id,
    doctorId,
    date,
    timeSlot,
    visitType,
    fee,
  });

  await appointment.populate("doctorId", DOCTOR_FIELDS);

  // Fire-and-forget background reminder; never await or let listener errors fail the response.
  try {
    appointmentEvents.emit("appointment-booked", {
      appointmentNo: appointment.appointmentNo,
      doctorName: doctor.name,
      date: appointment.date,
      timeSlot: appointment.timeSlot,
    });
  } catch (err) {
    console.error(`[REMINDER] emit error - ${err.message}`);
  }

  res.status(201).json({
    success: true,
    message: "Appointment booked",
    data: appointment,
  });
}

// GET /api/v1/appointments/my  (patient only)
// Only the logged-in patient's appointments, newest date first.
async function getMyAppointments(req, res) {
  const appointments = await Appointment.find({ patientId: req.user.id })
    .sort({ date: -1, timeSlot: -1 })
    .populate("doctorId", DOCTOR_FIELDS);

  res.status(200).json({
    success: true,
    count: appointments.length,
    data: appointments,
  });
}

// GET /api/v1/appointments/doctor  (doctor only)
// Returns only appointments assigned to the logged-in doctor.
async function getDoctorAppointments(req, res) {
  const doctorUser = await User.findById(req.user.id);
  const doctor = doctorUser ? await Doctor.findOne({ name: doctorUser.name }) : null;

  if (!doctor) {
    return res.status(200).json({
      success: true,
      count: 0,
      doctor: null,
      data: [],
    });
  }

  const appointments = await Appointment.find({ doctorId: doctor._id })
    .sort({ date: -1, timeSlot: -1 })
    .populate("patientId", PATIENT_FIELDS)
    .populate("doctorId", DOCTOR_FIELDS);

  res.status(200).json({
    success: true,
    count: appointments.length,
    doctor,
    data: appointments,
  });
}

// PATCH /api/v1/appointments/:id/cancel  (owner only)
async function cancelAppointment(req, res) {
  const appointment = await Appointment.findById(req.params.id); // bad id -> CastError -> 400

  if (!appointment) {
    return res.status(404).json({ success: false, message: "Appointment not found" });
  }

  // Ownership check: only the patient who booked it may cancel it.
  if (appointment.patientId.toString() !== req.user.id) {
    return res.status(403).json({
      success: false,
      message: "You can only cancel your own appointments",
    });
  }

  if (appointment.status !== "booked") {
    return res.status(400).json({
      success: false,
      message: `Only booked appointments can be cancelled (current status: ${appointment.status})`,
    });
  }

  appointment.status = "cancelled";
  await appointment.save();
  await appointment.populate("doctorId", DOCTOR_FIELDS);

  res.status(200).json({
    success: true,
    message: "Appointment cancelled",
    data: appointment,
  });
}

// PATCH /api/v1/appointments/:id/status  (doctor only)
// Body: { "status": "<next status>" }
// Allowed: booked -> checked-in -> in-consultation -> completed (one step forward only).
async function updateAppointmentStatus(req, res) {
  const { status: requestedStatus } = req.body || {};

  if (!requestedStatus) {
    return res.status(400).json({ success: false, message: "status is required in the request body" });
  }

  const appointment = await Appointment.findById(req.params.id);
  if (!appointment) {
    return res.status(404).json({ success: false, message: "Appointment not found" });
  }

  // Enforce doctor ownership when the logged-in doctor account maps to a Doctor profile.
  const doctorUser = await User.findById(req.user.id);
  if (doctorUser) {
    const ownedDoctor = await Doctor.findOne({ name: doctorUser.name });
    if (ownedDoctor && ownedDoctor._id.toString() !== appointment.doctorId.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only update appointments assigned to you",
      });
    }
  }

  const nextStatus = getNextStatus(appointment.status);

  if (!nextStatus) {
    return res.status(400).json({
      success: false,
      message: `Status cannot be changed once it is ${appointment.status}`,
    });
  }

  if (requestedStatus !== nextStatus) {
    return res.status(400).json({
      success: false,
      message: `Invalid status transition: ${appointment.status} -> ${requestedStatus}. Next allowed status is ${nextStatus}`,
    });
  }

  appointment.status = nextStatus;
  await appointment.save();
  await appointment.populate("patientId", PATIENT_FIELDS);
  await appointment.populate("doctorId", DOCTOR_FIELDS);

  res.status(200).json({
    success: true,
    message: `Appointment status changed to ${nextStatus}`,
    data: appointment,
  });
}

module.exports = {
  createAppointment,
  getMyAppointments,
  getDoctorAppointments,
  cancelAppointment,
  updateAppointmentStatus,
};
