const express = require("express");
const { register, login } = require("../controllers/authController");

const router = express.Router();

// Mounted at /api/v1/auth
router.post("/register", register); // public
router.post("/login", login); // public

module.exports = router;
