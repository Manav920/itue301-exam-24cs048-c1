// Entry point of the MediSlot backend API.

// Load variables from the .env file into process.env (must run first).
require("dotenv").config();

const app = require("./app");
const connectDB = require("./config/db");
const { registerReminderListener } = require("./listeners/reminderListener");

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
  console.warn("Warning: JWT_SECRET is not set. Protected routes will fail until it is added to .env");
}

// Connect to MongoDB first; only start accepting requests once it is connected.
async function startServer() {
  try {
    await connectDB();
    registerReminderListener();
    app.listen(PORT, () => {
      console.log(`MediSlot API listening on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
}

startServer();
