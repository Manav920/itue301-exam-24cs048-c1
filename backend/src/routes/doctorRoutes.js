const express = require("express");
const authGuard = require("../middleware/authGuard");
const authorize = require("../middleware/authorize");
const { getDoctors, toggleAvailability } = require("../controllers/doctorController");

const router = express.Router();

// Mounted at /api/v1/doctors
router.get("/", getDoctors); // public
router.patch("/:id", authGuard, authorize("doctor"), toggleAvailability); // doctor only

module.exports = router;
