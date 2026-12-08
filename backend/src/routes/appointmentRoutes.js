const express = require("express");
const authGuard = require("../middleware/authGuard");
const authorize = require("../middleware/authorize");
const validateAppointment = require("../middleware/validateAppointment");
const {
  createAppointment,
  getMyAppointments,
  getDoctorAppointments,
  cancelAppointment,
  updateAppointmentStatus,
} = require("../controllers/appointmentController");

const router = express.Router();

// Mounted at /api/v1/appointments. Every route needs a valid JWT.
router.use(authGuard);

// Patient books: JWT -> role patient -> body validation -> controller (DB).
router.post("/", authorize("patient"), validateAppointment, createAppointment);

// Patient's own list.
router.get("/my", authorize("patient"), getMyAppointments);

// Doctor's assigned appointments list.
router.get("/doctor", authorize("doctor"), getDoctorAppointments);

// Owner only: the ownership check is inside the controller (403 for others).
router.patch("/:id/cancel", cancelAppointment);

// Doctor moves the appointment one status forward.
router.patch("/:id/status", authorize("doctor"), updateAppointmentStatus);

module.exports = router;
