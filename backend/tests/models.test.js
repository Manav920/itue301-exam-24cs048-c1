// Tests for the Mongoose models and the database-error mapping in errorHandler.
// Uses a REAL local MongoDB database (separate test database, dropped after the run).
// Run with:  npm test   (MongoDB must be running locally)

const { test, before, after } = require("node:test");
const assert = require("node:assert");
const mongoose = require("mongoose");
const express = require("express");

const User = require("../src/models/User");
const Doctor = require("../src/models/Doctor");
const Appointment = require("../src/models/Appointment");
const errorHandler = require("../src/middleware/errorHandler");

const TEST_DB_URI =
  process.env.TEST_MONGO_URI_MODELS || "mongodb://127.0.0.1:27017/medislot_test_models";

before(async () => {
  await mongoose.connect(TEST_DB_URI);
  await mongoose.connection.dropDatabase();
  // Build the indexes defined in the schemas (unique email, compound indexes...).
  await Promise.all([User.init(), Doctor.init(), Appointment.init()]);
});

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

// Returns the ValidationError (or null) for a document without saving it.
function validationErrors(doc) {
  const error = doc.validateSync();
  return error ? Object.keys(error.errors) : [];
}

const appointmentData = () => ({
  appointmentNo: `MS${Date.now()}${Math.floor(Math.random() * 1000)}`,
  patientId: new mongoose.Types.ObjectId(),
  doctorId: new mongoose.Types.ObjectId(),
  date: new Date("2027-01-15T00:00:00.000Z"),
  timeSlot: "10:00",
});

// ---------------- User ----------------

test("User: name, email and password are required", () => {
  assert.deepStrictEqual(validationErrors(new User({})).sort(), ["email", "name", "password"]);
});

test("User: phone must be 10 digits and role must be in the enum", () => {
  const user = new User({ name: "A", email: "a@test.com", password: "x", phone: "12345", role: "superuser" });
  assert.deepStrictEqual(validationErrors(user).sort(), ["phone", "role"]);
});

test("User: role defaults to patient and email is stored lowercase", async () => {
  const user = await User.create({ name: "Riya", email: "RIYA@Test.COM", password: "hash", phone: "9876543210" });
  assert.strictEqual(user.role, "patient");
  assert.strictEqual(user.email, "riya@test.com");
  assert.ok(user.createdAt && user.updatedAt, "timestamps should be set");
});

test("User: password is not returned unless selected with +password", async () => {
  const found = await User.findOne({ email: "riya@test.com" });
  assert.strictEqual(found.password, undefined);
  const withPassword = await User.findOne({ email: "riya@test.com" }).select("+password");
  assert.strictEqual(withPassword.password, "hash");
});

test("User: duplicate email is rejected by the unique index (code 11000)", async () => {
  await assert.rejects(
    User.create({ name: "Copy", email: "riya@test.com", password: "x" }),
    (error) => error.code === 11000
  );
});

// ---------------- Doctor ----------------

test("Doctor: consultationFee must be between 100 and 5000", () => {
  const tooLow = new Doctor({ name: "D", specialization: "S", consultationFee: 50 });
  const tooHigh = new Doctor({ name: "D", specialization: "S", consultationFee: 6000 });
  assert.deepStrictEqual(validationErrors(tooLow), ["consultationFee"]);
  assert.deepStrictEqual(validationErrors(tooHigh), ["consultationFee"]);
});

test("Doctor: isAvailable defaults to true", async () => {
  const doctor = await Doctor.create({ name: "Dr. Test", specialization: "ENT", consultationFee: 600 });
  assert.strictEqual(doctor.isAvailable, true);
});

// ---------------- Appointment ----------------

test("Appointment: defaults are visitType in-person and status booked", () => {
  const appointment = new Appointment(appointmentData());
  assert.strictEqual(appointment.visitType, "in-person");
  assert.strictEqual(appointment.status, "booked");
  assert.deepStrictEqual(validationErrors(appointment), []);
});

test("Appointment: timeSlot, visitType, status enums and fee min are enforced", () => {
  const appointment = new Appointment({
    ...appointmentData(),
    timeSlot: "13:00",
    visitType: "phone",
    status: "done",
    fee: -1,
  });
  assert.deepStrictEqual(validationErrors(appointment).sort(), ["fee", "status", "timeSlot", "visitType"]);
});

test("Appointment: appointmentNo must be unique", async () => {
  const data = appointmentData();
  await Appointment.create(data);
  await assert.rejects(Appointment.create({ ...appointmentData(), appointmentNo: data.appointmentNo }), (e) => e.code === 11000);
});

test("Appointment: both compound indexes exist in MongoDB", async () => {
  const indexes = (await Appointment.collection.indexes()).map((index) => JSON.stringify(index.key));
  assert.ok(indexes.includes(JSON.stringify({ doctorId: 1, date: 1, timeSlot: 1 })));
  assert.ok(indexes.includes(JSON.stringify({ patientId: 1, date: -1 })));
});

test("Models: MongoDB collection names match User, Doctor, Appointment", () => {
  assert.strictEqual(User.collection.name, "User");
  assert.strictEqual(Doctor.collection.name, "Doctor");
  assert.strictEqual(Appointment.collection.name, "Appointment");
});

// ---------------- errorHandler mapping of real database errors ----------------

async function errorResponseFor(createError) {
  const app = express();
  app.get("/", async (req, res, next) => {
    try {
      await createError();
      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  });
  app.use(errorHandler);

  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  try {
    const res = await fetch(`http://localhost:${server.address().port}/`);
    return { status: res.status, body: await res.json() };
  } finally {
    server.close();
  }
}

test("errorHandler: ValidationError -> 400 with messages", async () => {
  const res = await errorResponseFor(() => Doctor.create({ name: "X", specialization: "Y", consultationFee: 10 }));
  assert.strictEqual(res.status, 400);
  assert.strictEqual(res.body.success, false);
  assert.deepStrictEqual(res.body.errors, ["Consultation fee must be at least 100"]);
});

test("errorHandler: duplicate key 11000 -> 409", async () => {
  const res = await errorResponseFor(() => User.create({ name: "Dup", email: "riya@test.com", password: "x" }));
  assert.strictEqual(res.status, 409);
  assert.strictEqual(res.body.message, "Duplicate value: email already exists");
});

test("errorHandler: CastError -> 400", async () => {
  const res = await errorResponseFor(() => Doctor.findById("not-an-id"));
  assert.strictEqual(res.status, 400);
  assert.match(res.body.message, /Invalid value for _id/);
});
