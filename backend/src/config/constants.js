// Fixed MediSlot business values, shared by validation middleware and models.

// Allowed appointment time slots.
const TIME_SLOTS = [
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
];

// Allowed visit types.
const VISIT_TYPES = ["in-person", "video"];

// User roles.
const ROLES = ["patient", "doctor", "admin"];

module.exports = { TIME_SLOTS, VISIT_TYPES, ROLES };
