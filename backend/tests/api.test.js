// End-to-end tests for all eight REST endpoints.
// Uses the REAL Express app and a REAL local MongoDB test database
// (dropped before and after the run). No mocks.
// Run with:  npm test   (MongoDB must be running locally)

const { test, before, after } = require("node:test");
const assert = require("node:assert");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

process.env.JWT_SECRET = "test-only-secret";

const app = require("../src/app");
const User = require("../src/models/User");
const Doctor = require("../src/models/Doctor");
const Appointment = require("../src/models/Appointment");

const TEST_DB_URI = process.env.TEST_MONGO_URI_API || "mongodb://127.0.0.1:27017/medislot_test_api";

let server;
let baseUrl;
const state = {}; // values shared between the tests below (they run in order)

before(async () => {
  await mongoose.connect(TEST_DB_URI);
  await mongoose.connection.dropDatabase();
  await Promise.all([User.init(), Doctor.init(), Appointment.init()]);

  // Doctors (real documents in the test database).
  state.availableDoctor = await Doctor.create({ name: "Dr. Neha Patel", specialization: "Dermatologist", consultationFee: 799 });
  state.unavailableDoctor = await Doctor.create({ name: "Dr. Vikram Rao", specialization: "Orthopedic", consultationFee: 900, isAvailable: false });

  // A doctor login is created directly in MongoDB (as the paper suggests),
  // because the public register endpoint can only create patients.
  await User.create({
    name: "Doctor User",
    email: "doctor@test.com",
    password: await bcrypt.hash("doctor123", 10),
    role: "doctor",
  });

  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://localhost:${server.address().port}`;
});

after(async () => {
  server.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

async function api(method, path, { token, body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(baseUrl + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, body: await res.json() };
}

function futureDate(daysAhead) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
const BOOKING_DATE = futureDate(5);

// ---------------- 1. Register ----------------

test("register: creates a patient (201) and never returns the password", async () => {
  const res = await api("POST", "/api/v1/auth/register", {
    body: { name: "Riya Shah", email: "riya@test.com", password: "secret123", phone: "9876543210" },
  });
  assert.strictEqual(res.status, 201);
  assert.strictEqual(res.body.data.user.role, "patient");
  assert.strictEqual(res.body.data.user.password, undefined);
  assert.ok(!JSON.stringify(res.body).includes("secret123"));
});

test("register: password is stored as a bcrypt hash", async () => {
  const user = await User.findOne({ email: "riya@test.com" }).select("+password");
  assert.notStrictEqual(user.password, "secret123");
  assert.match(user.password, /^\$2[aby]\$10\$/); // bcrypt hash format
  assert.ok(await bcrypt.compare("secret123", user.password));
});

test("register: role 'doctor' sent by the client is ignored (stays patient)", async () => {
  const res = await api("POST", "/api/v1/auth/register", {
    body: { name: "Sneaky", email: "sneaky@test.com", password: "secret123", phone: "9123456780", role: "doctor" },
  });
  assert.strictEqual(res.status, 201);
  assert.strictEqual(res.body.data.user.role, "patient");
  const saved = await User.findOne({ email: "sneaky@test.com" });
  assert.strictEqual(saved.role, "patient");
});

test("register: duplicate email -> 409", async () => {
  const res = await api("POST", "/api/v1/auth/register", {
    body: { name: "Copy", email: "RIYA@test.com", password: "secret123" },
  });
  assert.strictEqual(res.status, 409);
  assert.strictEqual(res.body.message, "Duplicate value: email already exists");
});

test("register: invalid phone -> 400 ValidationError", async () => {
  const res = await api("POST", "/api/v1/auth/register", {
    body: { name: "Bad Phone", email: "badphone@test.com", password: "secret123", phone: "123" },
  });
  assert.strictEqual(res.status, 400);
  assert.deepStrictEqual(res.body.errors, ["Phone must be exactly 10 digits"]);
});

// ---------------- 2. Login ----------------

test("login: valid credentials -> 200 with JWT (id, role, 1h expiry)", async () => {
  const res = await api("POST", "/api/v1/auth/login", { body: { email: "riya@test.com", password: "secret123" } });
  assert.strictEqual(res.status, 200);
  assert.ok(res.body.data.token);
  assert.strictEqual(res.body.data.user.password, undefined);

  const payload = JSON.parse(Buffer.from(res.body.data.token.split(".")[1], "base64url").toString());
  assert.strictEqual(payload.role, "patient");
  assert.ok(payload.id);
  assert.strictEqual(payload.exp - payload.iat, 3600);
  state.patientToken = res.body.data.token;

  const second = await api("POST", "/api/v1/auth/login", { body: { email: "sneaky@test.com", password: "secret123" } });
  state.otherPatientToken = second.body.data.token;

  const doctor = await api("POST", "/api/v1/auth/login", { body: { email: "doctor@test.com", password: "doctor123" } });
  assert.strictEqual(doctor.body.data.user.role, "doctor");
  state.doctorToken = doctor.body.data.token;
});

test("login: wrong password -> 401", async () => {
  const res = await api("POST", "/api/v1/auth/login", { body: { email: "riya@test.com", password: "wrong" } });
  assert.strictEqual(res.status, 401);
  assert.strictEqual(res.body.message, "Invalid email or password");
});

test("login: unknown email -> 401 (same message)", async () => {
  const res = await api("POST", "/api/v1/auth/login", { body: { email: "nobody@test.com", password: "secret123" } });
  assert.strictEqual(res.status, 401);
  assert.strictEqual(res.body.message, "Invalid email or password");
});

// ---------------- 3. GET /doctors ----------------

test("GET /doctors: public list with fees", async () => {
  const res = await api("GET", "/api/v1/doctors");
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.count, 2);
  assert.ok(res.body.data.every((d) => typeof d.consultationFee === "number"));
});

// ---------------- 4. PATCH /doctors/:id ----------------

test("PATCH /doctors/:id: patient -> 403", async () => {
  const res = await api("PATCH", `/api/v1/doctors/${state.availableDoctor._id}`, { token: state.patientToken });
  assert.strictEqual(res.status, 403);
});

test("PATCH /doctors/:id: no token -> 401", async () => {
  const res = await api("PATCH", `/api/v1/doctors/${state.availableDoctor._id}`);
  assert.strictEqual(res.status, 401);
});

test("PATCH /doctors/:id: doctor toggles availability (true -> false -> true)", async () => {
  const off = await api("PATCH", `/api/v1/doctors/${state.availableDoctor._id}`, { token: state.doctorToken });
  assert.strictEqual(off.status, 200);
  assert.strictEqual(off.body.data.isAvailable, false);
  const on = await api("PATCH", `/api/v1/doctors/${state.availableDoctor._id}`, { token: state.doctorToken });
  assert.strictEqual(on.body.data.isAvailable, true);
});

test("PATCH /doctors/:id: invalid id -> 400 (CastError)", async () => {
  const res = await api("PATCH", "/api/v1/doctors/not-an-id", { token: state.doctorToken });
  assert.strictEqual(res.status, 400);
});

// ---------------- 5. POST /appointments ----------------

test("POST /appointments: patient books a video visit (201), fee = 80% and client fee ignored", async () => {
  const res = await api("POST", "/api/v1/appointments", {
    token: state.patientToken,
    body: { doctorId: state.availableDoctor._id, date: BOOKING_DATE, timeSlot: "10:00", visitType: "video", fee: 1 },
  });
  assert.strictEqual(res.status, 201);
  assert.strictEqual(res.body.data.fee, 639); // Math.round(799 * 0.8) = 639
  assert.strictEqual(res.body.data.status, "booked");
  assert.match(res.body.data.appointmentNo, /^MS\d{16}$/);
  assert.strictEqual(res.body.data.date, `${BOOKING_DATE}T00:00:00.000Z`);
  state.appointment = res.body.data;
});

test("POST /appointments: in-person visit costs the full fee", async () => {
  const res = await api("POST", "/api/v1/appointments", {
    token: state.patientToken,
    body: { doctorId: state.availableDoctor._id, date: BOOKING_DATE, timeSlot: "11:00", visitType: "in-person" },
  });
  assert.strictEqual(res.status, 201);
  assert.strictEqual(res.body.data.fee, 799);
  state.secondAppointment = res.body.data;
});

test("POST /appointments: unavailable doctor -> 400", async () => {
  const res = await api("POST", "/api/v1/appointments", {
    token: state.patientToken,
    body: { doctorId: state.unavailableDoctor._id, date: BOOKING_DATE, timeSlot: "10:00", visitType: "in-person" },
  });
  assert.strictEqual(res.status, 400);
  assert.strictEqual(res.body.message, "Doctor is not available for booking");
});

test("POST /appointments: same doctor + date + slot -> 409 (double booking)", async () => {
  const res = await api("POST", "/api/v1/appointments", {
    token: state.otherPatientToken,
    body: { doctorId: state.availableDoctor._id, date: BOOKING_DATE, timeSlot: "10:00", visitType: "in-person" },
  });
  assert.strictEqual(res.status, 409);
});

test("POST /appointments: doctor role -> 403", async () => {
  const res = await api("POST", "/api/v1/appointments", {
    token: state.doctorToken,
    body: { doctorId: state.availableDoctor._id, date: BOOKING_DATE, timeSlot: "12:00", visitType: "video" },
  });
  assert.strictEqual(res.status, 403);
});

test("POST /appointments: invalid body -> 400 before any DB call", async () => {
  const res = await api("POST", "/api/v1/appointments", {
    token: state.patientToken,
    body: { doctorId: "123", date: "2020-01-01", timeSlot: "13:00", visitType: "phone" },
  });
  assert.strictEqual(res.status, 400);
  assert.strictEqual(res.body.errors.length, 4);
});

// ---------------- 6. GET /appointments/my ----------------

test("GET /appointments/my: patient sees only own appointments, populated doctor", async () => {
  const mine = await api("GET", "/api/v1/appointments/my", { token: state.patientToken });
  assert.strictEqual(mine.status, 200);
  assert.strictEqual(mine.body.count, 2);
  assert.deepStrictEqual(Object.keys(mine.body.data[0].doctorId).sort(), ["_id", "name", "specialization"]);

  const others = await api("GET", "/api/v1/appointments/my", { token: state.otherPatientToken });
  assert.strictEqual(others.body.count, 0);
});

// ---------------- 7. PATCH /appointments/:id/cancel ----------------

test("cancel: another patient -> 403", async () => {
  const res = await api("PATCH", `/api/v1/appointments/${state.appointment._id}/cancel`, { token: state.otherPatientToken });
  assert.strictEqual(res.status, 403);
});

test("cancel: owner cancels a booked appointment -> 200, status cancelled", async () => {
  const res = await api("PATCH", `/api/v1/appointments/${state.appointment._id}/cancel`, { token: state.patientToken });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.data.status, "cancelled");
});

test("cancel: already cancelled -> 400", async () => {
  const res = await api("PATCH", `/api/v1/appointments/${state.appointment._id}/cancel`, { token: state.patientToken });
  assert.strictEqual(res.status, 400);
});

test("cancelled slot can be booked again (201)", async () => {
  const res = await api("POST", "/api/v1/appointments", {
    token: state.otherPatientToken,
    body: { doctorId: state.availableDoctor._id, date: BOOKING_DATE, timeSlot: "10:00", visitType: "in-person" },
  });
  assert.strictEqual(res.status, 201);
  state.rebooked = res.body.data;
});

// ---------------- 8. PATCH /appointments/:id/status ----------------

test("status: patient -> 403", async () => {
  const res = await api("PATCH", `/api/v1/appointments/${state.rebooked._id}/status`, {
    token: state.otherPatientToken,
    body: { status: "checked-in" },
  });
  assert.strictEqual(res.status, 403);
});

test("status: skipped transition booked -> completed -> 400", async () => {
  const res = await api("PATCH", `/api/v1/appointments/${state.rebooked._id}/status`, {
    token: state.doctorToken,
    body: { status: "completed" },
  });
  assert.strictEqual(res.status, 400);
  assert.match(res.body.message, /Next allowed status is checked-in/);
});

test("status: valid forward transitions booked -> checked-in -> in-consultation -> completed", async () => {
  for (const status of ["checked-in", "in-consultation", "completed"]) {
    const res = await api("PATCH", `/api/v1/appointments/${state.rebooked._id}/status`, {
      token: state.doctorToken,
      body: { status },
    });
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.data.status, status);
  }
});

test("status: backward transition / change after completed -> 400", async () => {
  const res = await api("PATCH", `/api/v1/appointments/${state.rebooked._id}/status`, {
    token: state.doctorToken,
    body: { status: "booked" },
  });
  assert.strictEqual(res.status, 400);
});

test("status: cancelling a non-booked appointment -> 400", async () => {
  const otherPatient = await api("PATCH", `/api/v1/appointments/${state.rebooked._id}/cancel`, {
    token: state.otherPatientToken,
  });
  assert.strictEqual(otherPatient.status, 400);
});

// ---------------- Unknown route ----------------

test("unknown endpoint -> 404", async () => {
  const res = await api("GET", "/api/v1/unknown");
  assert.strictEqual(res.status, 404);
  assert.strictEqual(res.body.success, false);
});
