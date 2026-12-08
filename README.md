# MediSlot – Clinic Appointment Booking System

ITUE301 Advanced Web Development Frameworks – Practical Exam, Set B

| | |
|---|---|
| Enrollment ID | 24CS048 |
| Batch | C1 |
| Repository | itue301-exam-24cs048-c1 |

## Tech stack

- **Frontend:** React + Vite (`/frontend`)
- **Backend:** Node.js + Express.js (`/backend`)
- **Database:** MongoDB + Mongoose
- **Other:** JWT, bcrypt, node-cache, Node.js EventEmitter

## Folder structure

```
├── frontend/        React + Vite app
├── backend/         Express REST API
├── screenshots/     evidence screenshots for the report
├── documentation/   PDF report
├── README.md
└── .gitignore
```

## Setup

### MongoDB

Install and start MongoDB Community Server locally (default port 27017), or create a free
MongoDB Atlas cluster and copy its connection string. The database `medislot` and its
collections (`users`, `doctors`, `appointments`) are created automatically on first use.

### Environment variables (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and fill in:

| Variable | Example | Purpose |
|---|---|---|
| `PORT` | `5000` | Port the API listens on |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/medislot` | MongoDB connection string |
| `JWT_SECRET` | a long random string | Secret used to sign and verify JWTs |

`.env` is ignored by Git and must never be committed.

### Backend

```bash
cd backend
npm install
cp .env.example .env      # then fill in the values
npm run seed              # insert sample doctors (safe to run again, no duplicates)
npm run dev               # development (nodemon), or: npm start
```

Health check: `GET http://localhost:5000/api/health`

Run the automated tests (Node's built-in test runner, needs MongoDB running): `npm test`

The seed script adds four doctors (one with `isAvailable: false`). It matches doctors by name
and only inserts missing ones, so running it again creates no duplicates.

### Frontend

```bash
cd frontend
npm install
npm run dev               # opens on http://localhost:5173
```

_The remaining measurement tables will be added as each task is completed._

## Task 2 – Lazy loading and bundle size

`DoctorPanel` is loaded with `React.lazy()` and wrapped in `<Suspense fallback="Loading doctor tools…">`
(see `frontend/src/App.jsx`), so Vite builds it as a separate chunk that is downloaded only when a doctor opens `/doctor`.

Measured with `npm run build` (Vite 8.4.2). Full build output is saved in
`documentation/build-before-lazy-loading.txt` and `documentation/build-after-lazy-loading.txt`.

| Build | Main JS bundle | Main JS (gzip) | DoctorPanel chunk |
|---|---|---|---|
| Before lazy loading | `index-CUVO8vl4.js` 266.81 kB (266,817 bytes) | 84.76 kB | – (inside main bundle) |
| After lazy loading | `index-CMaCjb_Q.js` 268.55 kB (268,556 bytes) | 85.46 kB | `DoctorPanel-B6lt36y9.js` 0.22 kB (228 bytes), gzip 0.17 kB |

**Interpretation:** DoctorPanel is now a separate chunk and its code is no longer in the main bundle.
The main bundle did not get smaller (+1.74 kB) because DoctorPanel is currently only a heading and a
placeholder (228 bytes), which is less than the extra code needed to load a chunk on demand
(`lazy()` + dynamic `import()`). The benefit grows as the doctor-only page gets bigger.

### Task 2 screenshots (to be captured)

- [ ] `screenshots/task2-build-doctorpanel-chunk.png` – `npm run build` output showing the separate `DoctorPanel-*.js` chunk
- [ ] `screenshots/task2-network-slow3g.png` – DevTools Network tab (Slow 3G) showing the `DoctorPanel-*.js` chunk downloading only when `/doctor` is opened

## Task 3 – Express middleware pipeline

All middleware lives in `backend/src/middleware/`. Order in `backend/src/server.js`:

| # | Middleware | Scope | Purpose |
|---|---|---|---|
| 1 | `requestLogger` | global | Logs `[METHOD] [PATH] [STATUS] [RESPONSE-TIME ms]` on `res.on('finish')` |
| 2 | `cors()` | global | Allows the React app (another port) to call the API |
| 3 | `express.json()` | global | Parses JSON bodies into `req.body` |
| – | `authGuard` | per route | Verifies `Authorization: Bearer <JWT>`, sets `req.user = { id, role }`, else **401** |
| – | `authorize(...roles)` | per route, after `authGuard` | Allows only the listed roles, else **403** |
| – | `validateAppointment` | `POST /appointments` | Checks `doctorId` (ObjectId), `date` (valid, not past), `timeSlot`, `visitType` before any DB call, else **400** |
| 4 | `notFound` | after all routes | Unknown route → **404** |
| 5 | `errorHandler` | registered last | Returns `{ success: false, message }`; never sends stack traces |

Example log output:

```
[GET] [/api/health] [200] [6.64 ms]
[GET] [/api/v1/nothing] [404] [1.05 ms]
```

## Task 4 – MongoDB schemas and validation

Three collections, defined in `backend/src/models/` (all with `{ timestamps: true }`):

| Model | Key rules |
|---|---|
| `User` | `name` required · `email` required, unique, lowercase · `password` required, `select: false` · `phone` 10 digits · `role` enum patient/doctor/admin, default patient |
| `Doctor` | `name`, `specialization` required · `consultationFee` required, min 100, max 5000 · `isAvailable` default true |
| `Appointment` | `appointmentNo` required, unique · `patientId` → User · `doctorId` → Doctor · `date` (UTC midnight) · `timeSlot` enum of 8 slots · `visitType` in-person/video, default in-person · `fee` min 0 · `status` enum, default booked |

Compound indexes on `Appointment`: `{ doctorId: 1, date: 1, timeSlot: 1 }` (slot-clash check) and
`{ patientId: 1, date: -1 }` ("my appointments", newest first).

### Database error mapping (`backend/src/middleware/errorHandler.js`)

| Error | HTTP status | Example response |
|---|---|---|
| Mongoose `ValidationError` | 400 | `{ "success": false, "message": "Validation failed: Consultation fee must be at least 100", "errors": ["Consultation fee must be at least 100"] }` |
| MongoDB duplicate key (`code 11000`) | 409 | `{ "success": false, "message": "Duplicate value: email already exists" }` |
| Mongoose `CastError` | 400 | `{ "success": false, "message": "Invalid value for _id: not-an-id" }` |

These responses come from real MongoDB errors in `backend/tests/models.test.js`.

## Task 3 – REST API (`/api/v1`)

| # | Method | Endpoint | Access | Description |
|---|---|---|---|---|
| 1 | POST | `/api/v1/auth/register` | Public | Register a patient (bcrypt hash; role is always `patient`) |
| 2 | POST | `/api/v1/auth/login` | Public | Verify credentials; returns JWT `{ id, role }`, expires in 1 h |
| 3 | GET | `/api/v1/doctors` | Public | List doctors with consultation fees |
| 4 | PATCH | `/api/v1/doctors/:id` | Doctor | Toggle `isAvailable` |
| 5 | POST | `/api/v1/appointments` | Patient | Book an appointment (409 on slot clash, fee calculated by server) |
| 6 | GET | `/api/v1/appointments/my` | Patient | Own appointments, newest date first, doctor name + specialization populated |
| 7 | PATCH | `/api/v1/appointments/:id/cancel` | Owner only | Cancel own `booked` appointment (403 for others, 400 if not booked) |
| 8 | PATCH | `/api/v1/appointments/:id/status` | Doctor | Move one step forward: booked → checked-in → in-consultation → completed |

Protected routes need the header `Authorization: Bearer <token>`.
Status codes used: 200, 201, 400, 401, 403, 404, 409, 500.

**Doctor login:** the public register endpoint only creates patients. To create a doctor
account, register normally and then change the role in MongoDB (Compass or mongosh):

```js
db.users.updateOne({ email: "doctor@example.com" }, { $set: { role: "doctor" } })
```

### Example requests and responses

Book a video appointment (the `fee` sent by the client is ignored; 80% of ₹799 = ₹639):

```http
POST /api/v1/appointments
Authorization: Bearer <patient token>
Content-Type: application/json

{ "doctorId": "6b17c90587b516a9a062210a", "date": "2026-12-15", "timeSlot": "09:30", "visitType": "video", "fee": 1 }
```

```json
201 Created
{ "success": true, "message": "Appointment booked",
  "data": { "appointmentNo": "MS1796721106685391", "doctorId": { "_id": "6b17c90587b516a9a062210a", "name": "Dr. Neha Patel", "specialization": "Dermatologist" },
            "date": "2026-12-15T00:00:00.000Z", "timeSlot": "09:30", "visitType": "video", "fee": 639, "status": "booked" } }
```

Same doctor, date and slot again:

```json
409 Conflict
{ "success": false, "message": "This time slot (09:30) is already booked for this doctor" }
```

Login with a wrong password:

```json
401 Unauthorized
{ "success": false, "message": "Invalid email or password" }
```

Skipping a status (booked → completed):

```json
400 Bad Request
{ "success": false, "message": "Invalid status transition: booked -> completed. Next allowed status is checked-in" }
```

Another patient trying to cancel:

```json
403 Forbidden
{ "success": false, "message": "You can only cancel your own appointments" }
```

### Richardson Maturity Model

**Level 2.** The API uses resource-based URIs (`/doctors`, `/appointments/:id`), proper HTTP verbs
(GET/POST/PATCH) and meaningful status codes (201, 400, 401, 403, 404, 409); it does not return
hypermedia links (HATEOAS), which Level 3 would require.

### Automated tests

`npm test` runs 70 tests against the real Express app and a separate local MongoDB test
database (`tests/api.test.js`, `tests/models.test.js`, `tests/middleware.test.js`, `tests/e2e.test.js`, `tests/task5.test.js`).

## Task 5 – Caching, Event-Driven Processing and Scaling

### 1. `node-cache` for `GET /api/v1/doctors`

- **Implementation:** A shared `NodeCache` instance lives in `backend/src/config/cache.js` with cache key `doctors:all` and a **60-second TTL**.
- **Cache HIT / MISS:** `GET /api/v1/doctors` checks `cache.get("doctors:all")` first. On a **HIT**, it returns the cached array immediately with header `X-Cache: HIT` without querying MongoDB. On a **MISS**, it queries MongoDB (`Doctor.find().sort({ name: 1 }).lean()`), stores the result for 60 seconds, and returns header `X-Cache: MISS`.
- **Invalidation:** `PATCH /api/v1/doctors/:id` calls `cache.del("doctors:all")` only after `doctor.save()` succeeds, ensuring the next `GET /api/v1/doctors` returns `X-Cache: MISS` with the updated availability.

### 2. Measured Cache Performance

Measured locally against the Express server (`requestLogger` server-side response times) and MongoDB:

| Request | Cache | Response Time |
|---|---|---|
| 1 | MISS | 23.21 ms |
| 2 (after `PATCH` invalidation) | MISS | 4.03 ms |
| 3 (after `PATCH` invalidation) | MISS | 4.20 ms |
| 4 | HIT | 2.35 ms |
| 5 | HIT | 1.21 ms |
| 6 | HIT | 2.79 ms |

- **Average MISS** = `(23.21 + 4.03 + 4.20) / 3` = **10.48 ms**
- **Average HIT** = `(2.35 + 1.21 + 2.79) / 3` = **2.12 ms**
- **Interpretation:** Cache hits are ~5x faster on average than cache misses because serving `doctors:all` from in-memory `node-cache` eliminates MongoDB query and network round-trip overhead.

### 3. Event-Driven Background Processing (`EventEmitter`)

- **Event Class:** `backend/src/events/appointmentEvents.js` exports one shared `AppointmentEventEmitter` instance extending Node's `EventEmitter`.
- **Listener:** `backend/src/listeners/reminderListener.js` registers a single `"appointment-booked"` listener at server startup (`backend/src/server.js`) with `try/catch` and an `"error"` listener so background failures never crash the server. It logs `[REMINDER] start`, simulates an SMS delay (`setTimeout` 2000 ms), and logs `[REMINDER] done`.
- **Non-Blocking Controller:** After saving and populating the appointment in `POST /api/v1/appointments`, the controller emits `"appointment-booked"` (`appointmentNo`, `doctorName`, `date`, `timeSlot`) without `await` and immediately returns `201 Created`.

Actual console evidence from a live booking request:

```text
[REMINDER] start - 2026-12-08T09:58:44.519Z - MS1796723924497603
[POST] [/api/v1/appointments] [201] [87.48 ms]
[REMINDER] done - 2026-12-08T09:58:46.526Z - MS1796723924497603 (Dr. Asha Mehta, 2026-12-28, 12:00)
```

The HTTP `201` response completed in `87.48 ms`, while the background reminder finished ~2 seconds later (`2007 ms` after start).

### 4. Scaling Analysis (3 Backend Instances Behind a Load Balancer)

With three instances behind a load balancer, keeping state inside each Node process breaks stateless service design: `node-cache` creates isolated per-instance caches so `PATCH /doctors/:id` on instance 1 leaves stale `doctors:all` data on instances 2 and 3, an in-process `EventEmitter` cannot share or retry jobs across instances and loses pending 2-second reminders if an instance restarts, and a simple MongoDB `findOne` slot-clash check has a check-then-insert race condition when two patients book the same slot on different instances simultaneously. To keep all three instances truly stateless, replace `node-cache` with a shared distributed cache such as **Redis** (so all instances read and invalidate one cache), replace `EventEmitter` with a durable **message broker/queue** (such as Redis + BullMQ, RabbitMQ, or SQS) processed by background workers, and enforce slot uniqueness atomically at the **database level** using a MongoDB unique partial compound index on `{ doctorId: 1, date: 1, timeSlot: 1 }` (`partialFilterExpression: { status: { $ne: "cancelled" } }`) so concurrent double-bookings fail with `E11000` (`409 Conflict`).
