// Entry point of the MediSlot backend API.

// Load variables from the .env file into process.env (must run first).
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const requestLogger = require("./middleware/requestLogger");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

const app = express();
const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
  console.warn("Warning: JWT_SECRET is not set. Protected routes will fail until it is added to .env");
}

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

// API routes (/api/v1/...) are added here in the next subtasks.
// authGuard, authorize(...roles) and validateAppointment are applied per route.

// ---------------- Error handling (must be last) ----------------

// 4. No route matched -> 404.
app.use(notFound);

// 5. Any error passed to next(err) or thrown in a route -> JSON error response.
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`MediSlot API listening on http://localhost:${PORT}`);
});
