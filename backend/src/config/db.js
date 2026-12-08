const mongoose = require("mongoose");

// Connects to MongoDB using the MONGO_URI environment variable.
// Throws if the variable is missing or the connection fails,
// so the server never starts without a database.
async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri) {
    throw new Error("MONGO_URI is not set. Add it to backend/.env");
  }

  await mongoose.connect(uri);
  console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
}

module.exports = connectDB;
