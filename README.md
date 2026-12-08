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

### Backend

```bash
cd backend
npm install
cp .env.example .env      # then fill in the values
npm run dev               # development (nodemon), or: npm start
```

Health check: `GET http://localhost:5000/api/health`

Run the middleware tests (Node's built-in test runner): `npm test`

### Frontend

```bash
cd frontend
npm install
npm run dev               # opens on http://localhost:5173
```

_MongoDB setup and the remaining measurement tables will be added as each task is completed._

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
