// Fixed values from the MediSlot rules (same values the backend will validate).

// Allowed appointment time slots.
export const TIME_SLOTS = [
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
export const VISIT_TYPES = ["in-person", "video"];

// Video consultations cost 80% of the doctor's normal fee.
export const VIDEO_FEE_RATE = 0.8;
