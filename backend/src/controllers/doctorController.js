const Doctor = require("../models/Doctor");
const User = require("../models/User");
const {
  cache,
  DOCTORS_CACHE_KEY,
  DOCTORS_CACHE_TTL,
} = require("../config/cache");

// GET /api/v1/doctors  (public)
// Lists all doctors with their consultation fees, cached for 60 seconds.
async function getDoctors(req, res) {
  const cachedDoctors = cache.get(DOCTORS_CACHE_KEY);
  if (cachedDoctors) {
    res.set("X-Cache", "HIT");
    return res.status(200).json({
      success: true,
      count: cachedDoctors.length,
      data: cachedDoctors,
    });
  }

  const doctors = await Doctor.find().sort({ name: 1 }).lean();
  cache.set(DOCTORS_CACHE_KEY, doctors, DOCTORS_CACHE_TTL);

  res.set("X-Cache", "MISS");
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

  // Invalidate cached doctor list only after DB save succeeds.
  cache.del(DOCTORS_CACHE_KEY);

  res.status(200).json({
    success: true,
    message: `Doctor is now ${doctor.isAvailable ? "available" : "unavailable"}`,
    data: doctor,
  });
}

module.exports = { getDoctors, toggleAvailability };
