const mongoose = require("mongoose");
const { ROLES } = require("../config/constants");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true, // creates a unique index -> duplicate email gives error 11000
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Email is not valid"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      select: false, // never returned by queries unless asked with .select("+password")
    },
    phone: {
      type: String,
      match: [/^\d{10}$/, "Phone must be exactly 10 digits"],
    },
    role: {
      type: String,
      enum: { values: ROLES, message: "Role must be patient, doctor or admin" },
      default: "patient",
    },
  },
  { timestamps: true, collection: "User" } // adds createdAt and updatedAt; exact collection name
);

module.exports = mongoose.model("User", userSchema);
