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

### Frontend

```bash
cd frontend
npm install
npm run dev               # opens on http://localhost:5173
```

_MongoDB setup and the measurement tables will be added as each task is completed._
