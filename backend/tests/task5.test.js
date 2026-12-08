// Tests for Task 5: node-cache (GET/PATCH /doctors) and EventEmitter reminder processing.

const { test, before, after } = require("node:test");
const assert = require("node:assert");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

process.env.JWT_SECRET = "task5-test-secret";

const app = require("../src/app");
const { cache, DOCTORS_CACHE_KEY } = require("../src/config/cache");
const appointmentEvents = require("../src/events/appointmentEvents");
const { registerReminderListener } = require("../src/listeners/reminderListener");
const User = require("../src/models/User");
const Doctor = require("../src/models/Doctor");
const Appointment = require("../src/models/Appointment");

const TEST_DB_URI =
  process.env.TEST_MONGO_URI_TASK5 || "mongodb://127.0.0.1:27017/medislot_test_task5";

let server;
let baseUrl;
const state = {};

function futureDate(daysAhead) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

async function api(method, path, { token, body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(baseUrl + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  return {
    status: res.status,
    headers: res.headers,
    body: await res.json(),
  };
}

before(async () => {
  await mongoose.connect(TEST_DB_URI);
  await mongoose.connection.dropDatabase();
  await Promise.all([User.init(), Doctor.init(), Appointment.init()]);
  cache.flushAll();
  registerReminderListener();
  registerReminderListener(); // idempotent check

  state.doctor = await Doctor.create({
    name: "Dr. Asha Mehta",
    specialization: "General Physician",
    consultationFee: 500,
    isAvailable: true,
  });

  await User.create({
    name: "Dr. Asha Mehta",
    email: "asha.task5@test.com",
    password: await bcrypt.hash("doctor123", 10),
    role: "doctor",
  });

  await User.create({
    name: "Patient Task5",
    email: "patient.task5@test.com",
    password: await bcrypt.hash("patient123", 10),
    role: "patient",
  });

  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });
  baseUrl = `http://localhost:${server.address().port}`;

  const docLogin = await api("POST", "/api/v1/auth/login", {
    body: { email: "asha.task5@test.com", password: "doctor123" },
  });
  state.doctorToken = docLogin.body.data.token;

  const patLogin = await api("POST", "/api/v1/auth/login", {
    body: { email: "patient.task5@test.com", password: "patient123" },
  });
  state.patientToken = patLogin.body.data.token;
});

after(async () => {
  cache.flushAll();
  server.close();
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test("Cache: first GET returns MISS, second GET returns HIT, TTL is 60s", async () => {
  cache.del(DOCTORS_CACHE_KEY);

  const first = await api("GET", "/api/v1/doctors");
  assert.strictEqual(first.status, 200);
  assert.strictEqual(first.headers.get("x-cache"), "MISS");
  assert.ok(cache.get(DOCTORS_CACHE_KEY));

  const ttlMs = cache.getTtl(DOCTORS_CACHE_KEY) - Date.now();
  assert.ok(ttlMs > 55000 && ttlMs <= 60000);

  const second = await api("GET", "/api/v1/doctors");
  assert.strictEqual(second.status, 200);
  assert.strictEqual(second.headers.get("x-cache"), "HIT");
  assert.deepStrictEqual(second.body.data, first.body.data);
});

test("Cache: expires after TTL and next GET returns MISS", async () => {
  cache.ttl(DOCTORS_CACHE_KEY, 0.05); // 50ms for fast test expiration
  await new Promise((r) => setTimeout(r, 120));

  const res = await api("GET", "/api/v1/doctors");
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.headers.get("x-cache"), "MISS");
});

test("Cache: PATCH /doctors/:id invalidates doctors:all and next GET returns updated availability", async () => {
  // Warm the cache first
  const warm = await api("GET", "/api/v1/doctors");
  assert.strictEqual(warm.headers.get("x-cache"), "HIT");

  // Failed PATCH (403) must not invalidate cache
  const forbidden = await api("PATCH", `/api/v1/doctors/${state.doctor._id}`, {
    token: state.patientToken,
  });
  assert.strictEqual(forbidden.status, 403);
  assert.ok(cache.get(DOCTORS_CACHE_KEY));

  // Successful PATCH invalidates cache
  const updated = await api("PATCH", `/api/v1/doctors/${state.doctor._id}`, {
    token: state.doctorToken,
  });
  assert.strictEqual(updated.status, 200);
  assert.strictEqual(updated.body.data.isAvailable, false);
  assert.strictEqual(cache.get(DOCTORS_CACHE_KEY), undefined);

  // Next GET is MISS and returns updated availability
  const afterUpdate = await api("GET", "/api/v1/doctors");
  assert.strictEqual(afterUpdate.headers.get("x-cache"), "MISS");
  assert.strictEqual(afterUpdate.body.data[0].isAvailable, false);

  // Restore availability for booking test
  await api("PATCH", `/api/v1/doctors/${state.doctor._id}`, {
    token: state.doctorToken,
  });
});

test("Events: booking emits appointment-booked, returns 201 immediately, and logs reminder asynchronously", async () => {
  assert.strictEqual(appointmentEvents.listenerCount("appointment-booked"), 1);

  const emittedPayloads = [];
  const spy = (payload) => emittedPayloads.push(payload);
  appointmentEvents.once("appointment-booked", spy);

  const logs = [];
  const origLog = console.log;
  console.log = (...args) => {
    logs.push(args.join(" "));
    origLog(...args);
  };

  try {
    const start = Date.now();
    const res = await api("POST", "/api/v1/appointments", {
      token: state.patientToken,
      body: {
        doctorId: state.doctor._id,
        date: futureDate(6),
        timeSlot: "10:30",
        visitType: "video",
      },
    });
    const elapsed = Date.now() - start;

    assert.strictEqual(res.status, 201);
    assert.ok(elapsed < 1500, `Expected fast response without waiting 2s, got ${elapsed}ms`);
    assert.strictEqual(emittedPayloads.length, 1);
    assert.strictEqual(emittedPayloads[0].appointmentNo, res.body.data.appointmentNo);
    assert.strictEqual(emittedPayloads[0].doctorName, "Dr. Asha Mehta");
    assert.strictEqual(emittedPayloads[0].timeSlot, "10:30");

    assert.ok(
      logs.some((l) => l.includes(`[REMINDER] start`) && l.includes(res.body.data.appointmentNo))
    );

    await new Promise((r) => setTimeout(r, 2200));

    assert.ok(
      logs.some((l) => l.includes(`[REMINDER] done`) && l.includes(res.body.data.appointmentNo))
    );
  } finally {
    console.log = origLog;
  }
});

test("Events: listener error event is handled safely without crashing", () => {
  assert.doesNotThrow(() => {
    appointmentEvents.emit("error", new Error("Simulated reminder failure"));
  });
});
