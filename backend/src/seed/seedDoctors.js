// Seeds the doctors collection with sample doctors.
// Run with:  npm run seed
//
// Safe to run many times: each doctor is matched by name and only inserted
// if it does not exist yet ($setOnInsert), so no duplicates are created and
// later changes (e.g. a doctor toggling availability) are not overwritten.

require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Doctor = require("../models/Doctor");

const doctors = [
  { name: "Dr. Asha Mehta", specialization: "General Physician", consultationFee: 500, isAvailable: true },
  { name: "Dr. Rohan Shah", specialization: "Cardiologist", consultationFee: 1200, isAvailable: true },
  { name: "Dr. Neha Patel", specialization: "Dermatologist", consultationFee: 799, isAvailable: true },
  { name: "Dr. Vikram Rao", specialization: "Orthopedic", consultationFee: 900, isAvailable: false },
];

async function seedDoctors() {
  await connectDB();

  let inserted = 0;
  for (const doctor of doctors) {
    const result = await Doctor.updateOne(
      { name: doctor.name },
      { $setOnInsert: doctor },
      { upsert: true, runValidators: true }
    );
    if (result.upsertedCount === 1) inserted++;
  }

  const total = await Doctor.countDocuments();
  console.log(`Seed complete: ${inserted} inserted, ${doctors.length - inserted} already existed, ${total} doctors in total.`);
}

seedDoctors()
  .catch((error) => {
    console.error("Seeding failed:", error.message);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
