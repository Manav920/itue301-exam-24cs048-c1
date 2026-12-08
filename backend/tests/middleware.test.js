// Automated tests for the middleware pipeline.
// Run with:  npm test   (uses Node's built-in test runner, no extra packages)
//
// Each test builds a small Express app that uses the REAL middleware files,
// sends real HTTP requests to it, and checks the status code and JSON body.
// Tokens are signed with jsonwebtoken using a test-only secret.

const { test, before, after } = require("node:test");
const assert = require("node:assert");
const express = require("express");
const jwt = require("jsonwebtoken");

const authGuard = require("../src/middleware/authGuard");
const authorize = require("../src/middleware/authorize");
const validateAppointment = require("../src/middleware/validateAppointment");
const notFound = require("../src/middleware/notFound");
const errorHandler = require("../src/middleware/errorHandler");

const TEST_SECRET = "test-only-secret";
process.env.JWT_SECRET = TEST_SECRET;

const VALID_DOCTOR_ID = "64b7f0c2a1b2c3d4e5f60718";
let server;
let baseUrl;

before(async () => {
  const app = express();
  app.use(express.json());

  // Routes that exist only inside this test, to exercise the middleware.
  app.get("/protected", authGuard, (req, res) => res.json({ success: true, user: req.user }));
  app.get("/patient-only", authGuard, authorize("patient"), (req, res) => res.json({ success: true }));
  app.post("/validate", validateAppointment, (req, res) =>
    res.json({ success: true, date: req.body.date })
  );
  app.get("/crash", () => {
    throw new Error("secret internal detail");
  });

  app.use(notFound);
  app.use(errorHandler);

  await new Promise((resolve) => {
    server = app.listen(0, resolve); // port 0 = any free port
  });
  baseUrl = `http://localhost:${server.address().port}`;
});

after(() => server.close());

// Helpers
function makeToken(payload, options = { expiresIn: "1h" }, secret = TEST_SECRET) {
  return jwt.sign(payload, secret, options);
}

async function request(path, { method = "GET", token, body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(baseUrl + path, {
    method,
    headers,
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
  return { status: res.status, body: await res.json() };
}

function futureDate(daysAhead) {
  const d = new Date();
  d.setDate(d.getDate() + daysAhead);
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

const validBody = () => ({
  doctorId: VALID_DOCTOR_ID,
  date: futureDate(3),
  timeSlot: "10:30",
  visitType: "video",
});

// ---------------- authGuard ----------------

test("authGuard: missing token -> 401", async () => {
  const res = await request("/protected");
  assert.strictEqual(res.status, 401);
  assert.strictEqual(res.body.success, false);
});

test("authGuard: invalid token -> 401", async () => {
  const res = await request("/protected", { token: "not.a.real.token" });
  assert.strictEqual(res.status, 401);
  assert.match(res.body.message, /invalid token/);
});

test("authGuard: token signed with another secret -> 401", async () => {
  const token = makeToken({ id: "u1", role: "patient" }, { expiresIn: "1h" }, "wrong-secret");
  const res = await request("/protected", { token });
  assert.strictEqual(res.status, 401);
});

test("authGuard: expired token -> 401", async () => {
  const token = makeToken({ id: "u1", role: "patient" }, { expiresIn: -10 });
  const res = await request("/protected", { token });
  assert.strictEqual(res.status, 401);
  assert.match(res.body.message, /expired/);
});

test("authGuard: valid token -> req.user = { id, role }", async () => {
  const token = makeToken({ id: "u1", role: "patient" });
  const res = await request("/protected", { token });
  assert.strictEqual(res.status, 200);
  assert.deepStrictEqual(res.body.user, { id: "u1", role: "patient" });
});

// ---------------- authorize ----------------

test("authorize: wrong role -> 403", async () => {
  const token = makeToken({ id: "d1", role: "doctor" });
  const res = await request("/patient-only", { token });
  assert.strictEqual(res.status, 403);
  assert.strictEqual(res.body.success, false);
});

test("authorize: allowed role -> 200", async () => {
  const token = makeToken({ id: "p1", role: "patient" });
  const res = await request("/patient-only", { token });
  assert.strictEqual(res.status, 200);
});

// ---------------- validateAppointment ----------------

test("validateAppointment: valid body passes and date becomes UTC midnight", async () => {
  const body = validBody();
  const res = await request("/validate", { method: "POST", body });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.body.date, `${body.date}T00:00:00.000Z`);
});

test("validateAppointment: invalid doctorId -> 400", async () => {
  const res = await request("/validate", { method: "POST", body: { ...validBody(), doctorId: "123" } });
  assert.strictEqual(res.status, 400);
  assert.ok(res.body.errors.some((e) => e.includes("doctorId")));
});

test("validateAppointment: past date -> 400", async () => {
  const res = await request("/validate", { method: "POST", body: { ...validBody(), date: futureDate(-1) } });
  assert.strictEqual(res.status, 400);
  assert.ok(res.body.errors.some((e) => e.includes("past")));
});

test("validateAppointment: impossible date (2027-02-30) -> 400", async () => {
  const res = await request("/validate", { method: "POST", body: { ...validBody(), date: "2027-02-30" } });
  assert.strictEqual(res.status, 400);
});

test("validateAppointment: timeSlot not in allowed list -> 400", async () => {
  const res = await request("/validate", { method: "POST", body: { ...validBody(), timeSlot: "13:00" } });
  assert.strictEqual(res.status, 400);
  assert.ok(res.body.errors.some((e) => e.includes("timeSlot")));
});

test("validateAppointment: wrong visitType -> 400", async () => {
  const res = await request("/validate", { method: "POST", body: { ...validBody(), visitType: "phone" } });
  assert.strictEqual(res.status, 400);
  assert.ok(res.body.errors.some((e) => e.includes("visitType")));
});

test("validateAppointment: empty body -> 400 listing all 4 problems", async () => {
  const res = await request("/validate", { method: "POST", body: {} });
  assert.strictEqual(res.status, 400);
  assert.strictEqual(res.body.errors.length, 4);
});

// ---------------- 404 and error handler ----------------

test("unknown route -> 404 { success: false, message }", async () => {
  const res = await request("/does-not-exist");
  assert.strictEqual(res.status, 404);
  assert.strictEqual(res.body.success, false);
  assert.ok(res.body.message);
});

test("thrown error -> 500 without stack trace or internal message", async () => {
  const res = await request("/crash");
  assert.strictEqual(res.status, 500);
  assert.deepStrictEqual(res.body, { success: false, message: "Internal server error" });
});

test("invalid JSON body -> 400", async () => {
  const res = await request("/validate", { method: "POST", body: "{bad json" });
  assert.strictEqual(res.status, 400);
  assert.strictEqual(res.body.message, "Invalid JSON in request body");
});
