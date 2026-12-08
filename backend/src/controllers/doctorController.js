const Doctor = require("../models/Doctor");
const User = require("../models/User");

// GET /api/v1/doctors  (public)
// Lists all doctors with their consultation fees.
// (Caching with node-cache is added in Task 5.)
async function getDoctors(req, res) {
  const doctors = await Doctor.find().sort({ name: 1 });

  res.status(200).json({
    success: true,
    count: doctors.length,
    data: doctors,
  });
}

// PATCH /api/v1/doctors/:id  (doctor only)
// Toggles isAvailable between true and false.
// (Clearing the doctors cache is added in Task 5.)
async function toggleAvailability(req, res) {
  // An invalid id throws a CastError -> 400 via errorHandler.
  const doctor = await Doctor.findById(req.params.id);

  if (!doctor) {
    return res.status(404).json({ success: false, message: "Doctor not found" });
  }

  // Enforce ownership when the logged-in doctor account maps to a Doctor profile.
  const doctorUser = await User.findById(req.user.id);
  if (doctorUser) {
    const ownedDoctor = await Doctor.findOne({ name: doctorUser.name });
    if (ownedDoctor && ownedDoctor._id.toString() !== doctor._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only update your own availability",
      });
    }
  }

  doctor.isAvailable = !doctor.isAvailable;
  await doctor.save();

  res.status(200).json({
    success: true,
    message: `Doctor is now ${doctor.isAvailable ? "available" : "unavailable"}`,
    data: doctor,
  });
}

module.exports = { getDoctors, toggleAvailability };
