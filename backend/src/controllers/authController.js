const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

const SALT_ROUNDS = 10;
const MIN_PASSWORD_LENGTH = 6;

// Only the fields that are safe to send to the client (never the password hash).
function toSafeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    role: user.role,
  };
}

// POST /api/v1/auth/register  (public)
// Registers a PATIENT. Any "role" sent by the client is ignored.
async function register(req, res) {
  const { name, email, password, phone } = req.body || {};

  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    return res.status(400).json({
      success: false,
      message: `Password is required and must be at least ${MIN_PASSWORD_LENGTH} characters`,
    });
  }

  // Store only the bcrypt hash, never the plain password.
  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  // role is not passed, so the schema default "patient" is always used.
  // Errors (missing name, bad phone, duplicate email...) go to errorHandler.
  const user = await User.create({ name, email, password: hashedPassword, phone });

  res.status(201).json({
    success: true,
    message: "Registration successful",
    data: { user: toSafeUser(user) },
  });
}

// POST /api/v1/auth/login  (public)
// Checks email + password and returns a JWT { id, role } valid for 1 hour.
async function login(req, res) {
  const { email, password } = req.body || {};

  if (!email || !password) {
    return res.status(400).json({
      success: false,
      message: "Email and password are required",
    });
  }

  // password has select:false, so it must be requested explicitly.
  const user = await User.findOne({ email: String(email).toLowerCase().trim() }).select("+password");

  // Same message for "no such user" and "wrong password" so attackers
  // cannot find out which emails are registered.
  const passwordMatches = user ? await bcrypt.compare(password, user.password) : false;
  if (!passwordMatches) {
    return res.status(401).json({
      success: false,
      message: "Invalid email or password",
    });
  }

  const token = jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: "1h",
  });

  res.status(200).json({
    success: true,
    message: "Login successful",
    data: { token, user: toSafeUser(user) },
  });
}

module.exports = { register, login };
