// Small business-rule helpers for appointments (no database access here).

// Video consultations cost 80% of the doctor's normal fee.
const VIDEO_FEE_RATE = 0.8;

// Allowed forward status changes. Anything else (backward, skipped,
// or from completed/cancelled) is not allowed.
const NEXT_STATUS = {
  booked: "checked-in",
  "checked-in": "in-consultation",
  "in-consultation": "completed",
};

// Server-side fee: in-person = full fee, video = 80% rounded to the nearest rupee.
function calculateFee(consultationFee, visitType) {
  if (visitType === "video") {
    return Math.round(consultationFee * VIDEO_FEE_RATE);
  }
  return consultationFee;
}

// Unique appointment number: "MS" + current timestamp + 3 random digits.
// e.g. MS1765183512345042
function generateAppointmentNo() {
  const randomDigits = String(Math.floor(Math.random() * 1000)).padStart(3, "0");
  return `MS${Date.now()}${randomDigits}`;
}

// Returns the only status a given status may move to, or undefined if none.
function getNextStatus(currentStatus) {
  return NEXT_STATUS[currentStatus];
}

module.exports = { calculateFee, generateAppointmentNo, getNextStatus };
