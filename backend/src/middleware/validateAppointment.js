const mongoose = require("mongoose");
const { TIME_SLOTS, VISIT_TYPES } = require("../config/constants");

// Converts "YYYY-MM-DD" into a Date at UTC midnight.
// Returns null if the text is not a real calendar date (e.g. 2026-02-30).
function parseDateOnly(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value));
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  const isRealDate =
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;
  return isRealDate ? date : null;
}

// Today's date (server's local calendar day) at UTC midnight.
function todayAtUtcMidnight() {
  const now = new Date();
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

// Validates the body of POST /api/v1/appointments BEFORE any database call.
// Invalid input -> 400 with the list of problems.
function validateAppointment(req, res, next) {
  const { doctorId, date, timeSlot, visitType } = req.body || {};
  const errors = [];

  if (!mongoose.isValidObjectId(doctorId)) {
    errors.push("doctorId must be a valid MongoDB ObjectId");
  }

  const appointmentDate = parseDateOnly(date);
  if (!appointmentDate) {
    errors.push("date must be a valid date in YYYY-MM-DD format");
  } else if (appointmentDate < todayAtUtcMidnight()) {
    errors.push("date cannot be in the past");
  }

  if (!TIME_SLOTS.includes(timeSlot)) {
    errors.push(`timeSlot must be one of: ${TIME_SLOTS.join(", ")}`);
  }

  if (!VISIT_TYPES.includes(visitType)) {
    errors.push(`visitType must be one of: ${VISIT_TYPES.join(", ")}`);
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid appointment data",
      errors,
    });
  }

  // Store the date as UTC midnight so the clash check compares equal dates.
  req.body.date = appointmentDate;
  next();
}

module.exports = validateAppointment;
