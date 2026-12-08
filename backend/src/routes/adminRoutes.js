const express = require("express");
const authGuard = require("../middleware/authGuard");
const authorize = require("../middleware/authorize");
const {
  getAllUsers,
  getAllAppointments,
} = require("../controllers/adminController");

const router = express.Router();

// Mounted at /api/v1/admin. Every route requires a valid JWT and admin role.
router.use(authGuard, authorize("admin"));

router.get("/users", getAllUsers);
router.get("/appointments", getAllAppointments);

module.exports = router;
