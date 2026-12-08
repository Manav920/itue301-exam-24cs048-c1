// Builds the Express application (middleware + routes) without starting it.
// server.js starts it; the tests import it directly.

const express = require("express");
const cors = require("cors");
const requestLogger = require("./middleware/requestLogger");
const authRoutes = require("./routes/authRoutes");
const doctorRoutes = require("./routes/doctorRoutes");
const appointmentRoutes = require("./routes/appointmentRoutes");
const adminRoutes = require("./routes/adminRoutes");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

const app = express();

// ---------------- Middleware pipeline (order matters) ----------------

// 1. Log every request (registered first so it sees all requests, even 404s).
app.use(requestLogger);

// 2. Allow the React frontend (different port) to call this API.
app.use(cors());

// 3. Parse JSON request bodies into req.body.
app.use(express.json());

// ---------------- Routes ----------------

// Health check: confirms the API server is running.
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "MediSlot API is running",
  });
});

// REST API v1. authGuard, authorize(...roles) and validateAppointment
// are applied per route inside these routers.
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/doctors", doctorRoutes);
app.use("/api/v1/appointments", appointmentRoutes);
app.use("/api/v1/admin", adminRoutes);

// ---------------- Error handling (must be last) ----------------

// 4. No route matched -> 404.
app.use(notFound);

// 5. Any error passed to next(err) or thrown in a route -> JSON error response.
app.use(errorHandler);

module.exports = app;
