// End-to-end verification for Phase 5: Patient, Doctor, Admin workflows and security.
// Uses the real Express app and a real local MongoDB test database.

const { test, before, after } = require("node:test");
const assert = require("node:assert");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

process.env.JWT_SECRET = "e2e-test-secret";

const app = require("../src/app");
const User = require("../src/models/User");
const Doctor = require("../src/models/Doctor");
const Appointment = require("../src/models/Appointment");

const TEST_DB_URI =
  process.env.TEST_MONGO_URI_E2E || "mongodb://127.0.0.1:27017/medislot_test_e2e";

let server;
let baseUrl;
const state = {};

function futureDate(daysAhead) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const BOOKING_DATE = futureDate(7);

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

before(async () => {
  await mongoose.connect(TEST_DB_URI);
  await mongoose.connection.dropDatabase();
  await Promise.all([User.init(), Doctor.init(), Appointment.init()]);

  state.docAsha = await Doctor.create({
    name: "Dr. Asha Mehta",
    specialization: "General Physician",
    consultationFee: 500,
    isAvailable: true,
  });
  state.docRohan = await Doctor.create({
    name: "Dr. Rohan Shah",
    specialization: "Cardiologist",
    consultationFee: 1200,
    isAvailable: true,
  });
  state.docUnavailable = await Doctor.create({
    name: "Dr. Vikram Rao",
    specialization: "Orthopedic",
    consultationFee: 900,
    isAvailable: false,
  });

  await User.create({
    name: "Dr. Asha Mehta",
    email: "asha@medislot.test",
    password: await bcrypt.hash("doctor123", 10),
    phone: "9988776655",
    role: "doctor",
  });

  await User.create({
    name: "Clinic Admin",
    email: "admin@medislot.test",
    password: await bcrypt.hash("admin123", 10),
    phone: "9123456780",
    role: "admin",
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

test("E2E Patient: register (ignores elevated role), login, browse doctors, book, view, cancel", async () => {
  const reg = await api("POST", "/api/v1/auth/register", {
    body: {
      name: "E2E Patient",
      email: "patient@medislot.test",
      password: "secret123",
      phone: "9876543210",
      role: "admin",
    },
  });
  assert.strictEqual(reg.status, 201);
  assert.strictEqual(reg.body.data.user.role, "patient");

  const loginRes = await api("POST", "/api/v1/auth/login", {
    body: { email: "patient@medislot.test", password: "secret123" },
  });
  assert.strictEqual(loginRes.status, 200);
  state.patientToken = loginRes.body.data.token;

  const doctorsRes = await api("GET", "/api/v1/doctors");
  assert.strictEqual(doctorsRes.status, 200);
  assert.strictEqual(doctorsRes.body.count, 3);

  // Book with Dr. Asha Mehta (video -> 80% of 500 = 400; client fee ignored)
  const bookAsha = await api("POST", "/api/v1/appointments", {
    token: state.patientToken,
    body: {
      doctorId: state.docAsha._id,
      date: BOOKING_DATE,
      timeSlot: "09:30",
      visitType: "video",
      fee: 1,
    },
  });
  assert.strictEqual(bookAsha.status, 201);
  assert.strictEqual(bookAsha.body.data.fee, 400);
  assert.match(bookAsha.body.data.appointmentNo, /^MS\d+/);
  state.ashaAppointmentId = bookAsha.body.data._id;

  // Book another appointment with Dr. Rohan Shah (for doctor isolation check)
  const bookRohan = await api("POST", "/api/v1/appointments", {
    token: state.patientToken,
    body: {
      doctorId: state.docRohan._id,
      date: BOOKING_DATE,
      timeSlot: "10:00",
      visitType: "in-person",
    },
  });
  assert.strictEqual(bookRohan.status, 201);
  state.rohanAppointmentId = bookRohan.body.data._id;

  // Duplicate slot -> 409
  const dup = await api("POST", "/api/v1/appointments", {
    token: state.patientToken,
    body: {
      doctorId: state.docAsha._id,
      date: BOOKING_DATE,
      timeSlot: "09:30",
      visitType: "in-person",
    },
  });
  assert.strictEqual(dup.status, 409);

  // Unavailable doctor -> 400
  const unavail = await api("POST", "/api/v1/appointments", {
    token: state.patientToken,
    body: {
      doctorId: state.docUnavailable._id,
      date: BOOKING_DATE,
      timeSlot: "11:00",
      visitType: "in-person",
    },
  });
  assert.strictEqual(unavail.status, 400);

  // View my appointments
  const mine = await api("GET", "/api/v1/appointments/my", {
    token: state.patientToken,
  });
  assert.strictEqual(mine.status, 200);
  assert.strictEqual(mine.body.count, 2);

  // Cancel Dr. Rohan's appointment
  const cancelRes = await api(
    "PATCH",
    `/api/v1/appointments/${state.rohanAppointmentId}/cancel`,
    { token: state.patientToken }
  );
  assert.strictEqual(cancelRes.status, 200);
  assert.strictEqual(cancelRes.body.data.status, "cancelled");
});

test("E2E Doctor: login, view only assigned appointments, ownership checks, toggle availability, advance status", async () => {
  const loginRes = await api("POST", "/api/v1/auth/login", {
    body: { email: "asha@medislot.test", password: "doctor123" },
  });
  assert.strictEqual(loginRes.status, 200);
  state.doctorToken = loginRes.body.data.token;

  // Doctor sees ONLY Dr. Asha Mehta's appointment (not Dr. Rohan's)
  const docAppts = await api("GET", "/api/v1/appointments/doctor", {
    token: state.doctorToken,
  });
  assert.strictEqual(docAppts.status, 200);
  assert.strictEqual(docAppts.body.count, 1);
  assert.strictEqual(docAppts.body.data[0]._id, state.ashaAppointmentId);
  assert.strictEqual(docAppts.body.doctor._id, String(state.docAsha._id));

  // Doctor cannot toggle another doctor's availability -> 403
  const otherToggle = await api("PATCH", `/api/v1/doctors/${state.docRohan._id}`, {
    token: state.doctorToken,
  });
  assert.strictEqual(otherToggle.status, 403);

  // Doctor toggles own availability
  const toggleOwn = await api("PATCH", `/api/v1/doctors/${state.docAsha._id}`, {
    token: state.doctorToken,
  });
  assert.strictEqual(toggleOwn.status, 200);
  assert.strictEqual(toggleOwn.body.data.isAvailable, false);

  // Doctor cannot update another doctor's appointment -> 403
  const otherStatus = await api(
    "PATCH",
    `/api/v1/appointments/${state.rohanAppointmentId}/status`,
    { token: state.doctorToken, body: { status: "checked-in" } }
  );
  assert.strictEqual(otherStatus.status, 403);

  // Forward-only transitions: booked -> checked-in -> in-consultation -> completed
  for (const nextStatus of ["checked-in", "in-consultation", "completed"]) {
    const step = await api(
      "PATCH",
      `/api/v1/appointments/${state.ashaAppointmentId}/status`,
      { token: state.doctorToken, body: { status: nextStatus } }
    );
    assert.strictEqual(step.status, 200);
    assert.strictEqual(step.body.data.status, nextStatus);
  }
});

test("E2E Admin & Security: view users/doctors/appointments, unauthorized access, invalid credentials, expired JWT", async () => {
  const loginRes = await api("POST", "/api/v1/auth/login", {
    body: { email: "admin@medislot.test", password: "admin123" },
  });
  assert.strictEqual(loginRes.status, 200);
  state.adminToken = loginRes.body.data.token;

  const usersRes = await api("GET", "/api/v1/admin/users", {
    token: state.adminToken,
  });
  assert.strictEqual(usersRes.status, 200);
  assert.strictEqual(usersRes.body.count, 3);
  assert.ok(!JSON.stringify(usersRes.body).includes("password"));

  const apptsRes = await api("GET", "/api/v1/admin/appointments", {
    token: state.adminToken,
  });
  assert.strictEqual(apptsRes.status, 200);
  assert.strictEqual(apptsRes.body.count, 2);

  // Unauthorized role access -> 403
  const patientAdmin = await api("GET", "/api/v1/admin/users", {
    token: state.patientToken,
  });
  assert.strictEqual(patientAdmin.status, 403);

  const doctorAdmin = await api("GET", "/api/v1/admin/appointments", {
    token: state.doctorToken,
  });
  assert.strictEqual(doctorAdmin.status, 403);

  const patientDoctorRoute = await api("GET", "/api/v1/appointments/doctor", {
    token: state.patientToken,
  });
  assert.strictEqual(patientDoctorRoute.status, 403);

  // Invalid credentials -> 401
  const badLogin = await api("POST", "/api/v1/auth/login", {
    body: { email: "admin@medislot.test", password: "wrong-password" },
  });
  assert.strictEqual(badLogin.status, 401);

  // Expired JWT -> 401
  const expiredToken = jwt.sign(
    { id: "000000000000000000000001", role: "admin" },
    process.env.JWT_SECRET,
    { expiresIn: -10 }
  );
  const expiredRes = await api("GET", "/api/v1/admin/users", {
    token: expiredToken,
  });
  assert.strictEqual(expiredRes.status, 401);
});
