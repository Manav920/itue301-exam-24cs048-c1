// Entry point of the MediSlot backend API.

// Load variables from the .env file into process.env (must run first).
require("dotenv").config();

const express = require("express");
const cors = require("cors");

const app = express();
const PORT = process.env.PORT || 5000;

// Allow the React frontend (different port) to call this API.
app.use(cors());

// Parse JSON request bodies into req.body.
app.use(express.json());

// Health check: confirms the API server is running.
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "MediSlot API is running",
  });
});

app.listen(PORT, () => {
  console.log(`MediSlot API listening on http://localhost:${PORT}`);
});
