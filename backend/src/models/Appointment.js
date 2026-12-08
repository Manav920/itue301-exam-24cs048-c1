const mongoose = require("mongoose");
const { TIME_SLOTS, VISIT_TYPES } = require("../config/constants");

const APPOINTMENT_STATUSES = [
  "booked",
  "checked-in",
  "in-consultation",
  "completed",
  "cancelled",
];

const appointmentSchema = new mongoose.Schema(
  {
    appointmentNo: {
      type: String,
      required: [true, "Appointment number is required"],
      unique: true,
    },
    patientId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Patient is required"],
    },
    doctorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Doctor",
      required: [true, "Doctor is required"],
    },
    date: {
      type: Date, // stored at UTC midnight, e.g. 2026-12-15T00:00:00.000Z
      required: [true, "Date is required"],
    },
    timeSlot: {
      type: String,
      required: [true, "Time slot is required"],
      enum: { values: TIME_SLOTS, message: "Time slot {VALUE} is not allowed" },
    },
    visitType: {
      type: String,
      enum: { values: VISIT_TYPES, message: "Visit type must be in-person or video" },
      default: "in-person",
    },
    fee: {
      type: Number,
      min: [0, "Fee cannot be negative"],
    },
    status: {
      type: String,
      enum: { values: APPOINTMENT_STATUSES, message: "Status {VALUE} is not allowed" },
      default: "booked",
    },
  },
  { timestamps: true, collection: "Appointment" }
);

// Compound indexes
// 1. Fast slot-clash check: same doctor + date + time slot.
appointmentSchema.index({ doctorId: 1, date: 1, timeSlot: 1 });
// 2. Fast "my appointments" list: one patient, newest date first.
appointmentSchema.index({ patientId: 1, date: -1 });

const Appointment = mongoose.model("Appointment", appointmentSchema);

module.exports = Appointment;
module.exports.APPOINTMENT_STATUSES = APPOINTMENT_STATUSES;
