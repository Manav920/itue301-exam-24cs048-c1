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
