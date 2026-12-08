const User = require("../models/User");
const Appointment = require("../models/Appointment");

// GET /api/v1/admin/users  (admin only)
// Returns all registered users without password hashes.
async function getAllUsers(req, res) {
  const users = await User.find().select("-password").sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    count: users.length,
    data: users,
  });
}

// GET /api/v1/admin/appointments  (admin only)
// Returns all appointments across the clinic, newest date first.
async function getAllAppointments(req, res) {
  const appointments = await Appointment.find()
    .sort({ date: -1, timeSlot: -1 })
    .populate("patientId", "name email phone")
    .populate("doctorId", "name specialization");

  res.status(200).json({
    success: true,
    count: appointments.length,
    data: appointments,
  });
}

module.exports = { getAllUsers, getAllAppointments };
