import { useState } from "react";
import SampleDataNotice from "../components/SampleDataNotice";
import StatusBadge from "../components/StatusBadge";
import { formatDate } from "../utils/formatDate";
import { TEMP_APPOINTMENTS, TEMP_DOCTORS } from "../data/tempSampleData";
import "./DoctorPanel.css";
import "./AdminPanel.css";

// Matches backend NEXT_STATUS forward-only workflow.
const NEXT_STATUS = {
  booked: "checked-in",
  "checked-in": "in-consultation",
  "in-consultation": "completed",
};

const NEXT_ACTION_LABEL = {
  booked: "Check In",
  "checked-in": "Start Consultation",
  "in-consultation": "Mark Completed",
};

function DoctorPanel() {
  // Pending Task 5 API integration: using temporary sample data.
  const [isAvailable, setIsAvailable] = useState(TEMP_DOCTORS[0].isAvailable);
  const [appointments, setAppointments] = useState(TEMP_APPOINTMENTS);
  const [feedback, setFeedback] = useState("");

  const activeCount = appointments.filter((a) =>
    ["booked", "checked-in", "in-consultation"].includes(a.status)
  ).length;
  const completedCount = appointments.filter(
    (a) => a.status === "completed"
  ).length;

  function handleToggleAvailability() {
    const next = !isAvailable;
    setIsAvailable(next);
    setFeedback(
      `Availability updated locally to ${next ? "Available" : "Unavailable"} (PATCH /api/v1/doctors/:id will connect in Task 5).`
    );
  }

  function handleAdvanceStatus(appointmentNo, currentStatus) {
    const nextStatus = NEXT_STATUS[currentStatus];
    if (!nextStatus) return;

    setAppointments((current) =>
      current.map((apt) =>
        apt.appointmentNo === appointmentNo
          ? { ...apt, status: nextStatus }
          : apt
      )
    );
    setFeedback(
      `Appointment ${appointmentNo} moved from ${currentStatus} to ${nextStatus} locally (PATCH /api/v1/appointments/:id/status will connect in Task 5).`
    );
  }

  return (
    <section className="doctor-panel">
      <div className="page-header">
        <div>
          <h2>Doctor Dashboard</h2>
          <p className="page-subtitle">
            Manage your availability and update assigned patient consultations.
          </p>
        </div>
      </div>

      <SampleDataNotice>
        Pending backend API: no doctor-assigned appointments endpoint exists yet
        (e.g. <code>GET /api/v1/appointments/doctor</code>). Displaying sample
        data; availability and status updates are simulated locally until Task 5.
      </SampleDataNotice>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Assigned Appointments</div>
          <div className="stat-value">{appointments.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active Queue</div>
          <div className="stat-value">{activeCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed</div>
          <div className="stat-value">{completedCount}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Schedule Status</div>
          <div className="stat-value">{isAvailable ? "Open" : "Paused"}</div>
        </div>
      </div>

      <div className="doctor-availability-card">
        <div className="doctor-availability-info">
          <h3>
            Consultation Availability
            <span
              className={`availability-pill ${isAvailable ? "available" : "unavailable"}`}
            >
              {isAvailable ? "Available" : "Unavailable"}
            </span>
          </h3>
          <p>
            Control whether patients can book new appointments with you.
          </p>
        </div>
        <button
          type="button"
          className={isAvailable ? "btn-secondary" : "btn-primary"}
          onClick={handleToggleAvailability}
        >
          {isAvailable ? "Set Unavailable" : "Set Available"}
        </button>
      </div>

      {feedback && <p className="status-feedback">{feedback}</p>}

      <h3 className="doctor-section-title">
        Assigned Appointments ({appointments.length})
      </h3>

      {appointments.length === 0 ? (
        <div className="state-box">No appointments assigned yet.</div>
      ) : (
        <div className="table-wrapper">
          <table className="admin-table">
            <thead>
              <tr>
                <th>No.</th>
                <th>Patient</th>
                <th>Date</th>
                <th>Slot</th>
                <th>Visit</th>
                <th>Fee</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {appointments.map((apt) => {
                const actionLabel = NEXT_ACTION_LABEL[apt.status];
                return (
                  <tr key={apt._id}>
                    <td>{apt.appointmentNo}</td>
                    <td>{apt.patientName}</td>
                    <td>{formatDate(apt.date)}</td>
                    <td>{apt.timeSlot}</td>
                    <td>{apt.visitType}</td>
                    <td>₹{apt.fee}</td>
                    <td>
                      <StatusBadge status={apt.status} />
                    </td>
                    <td>
                      {actionLabel ? (
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={() =>
                            handleAdvanceStatus(apt.appointmentNo, apt.status)
                          }
                        >
                          {actionLabel}
                        </button>
                      ) : (
                        <span>—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

export default DoctorPanel;
