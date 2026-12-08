import { useEffect, useState } from "react";
import StatusBadge from "../components/StatusBadge";
import { formatDate } from "../utils/formatDate";
import {
  fetchDoctorAppointments,
  updateAppointmentStatus,
} from "../services/appointmentService";
import { toggleDoctorAvailability } from "../services/doctorService";
import { getApiErrorMessage } from "../services/api";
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
  const [doctor, setDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [togglingAvailability, setTogglingAvailability] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [actionError, setActionError] = useState("");

  async function loadDashboard() {
    setLoading(true);
    setError("");
    try {
      const res = await fetchDoctorAppointments();
      setDoctor(res.doctor || null);
      setAppointments(res.data || []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load doctor dashboard."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  async function handleToggleAvailability() {
    if (!doctor?._id) return;
    setFeedback("");
    setActionError("");
    setTogglingAvailability(true);

    try {
      const res = await toggleDoctorAvailability(doctor._id);
      setDoctor(res.data);
      setFeedback(res.message || "Availability updated.");
    } catch (err) {
      setActionError(getApiErrorMessage(err, "Could not update availability."));
    } finally {
      setTogglingAvailability(false);
    }
  }

  async function handleAdvanceStatus(appointmentId, currentStatus) {
    const nextStatus = NEXT_STATUS[currentStatus];
    if (!nextStatus) return;

    setFeedback("");
    setActionError("");
    setUpdatingId(appointmentId);

    try {
      const res = await updateAppointmentStatus(appointmentId, nextStatus);
      const updated = res.data;
      setAppointments((current) =>
        current.map((apt) => (apt._id === updated._id ? updated : apt))
      );
      setFeedback(
        res.message || `Appointment ${updated.appointmentNo} moved to ${updated.status}.`
      );
    } catch (err) {
      setActionError(getApiErrorMessage(err, "Could not update appointment status."));
    } finally {
      setUpdatingId(null);
    }
  }

  const activeCount = appointments.filter((a) =>
    ["booked", "checked-in", "in-consultation"].includes(a.status)
  ).length;
  const completedCount = appointments.filter(
    (a) => a.status === "completed"
  ).length;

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

      {loading ? (
        <div className="state-box">Loading doctor dashboard…</div>
      ) : error ? (
        <div className="state-box error">
          <p>{error}</p>
          <button type="button" className="btn-secondary" onClick={loadDashboard}>
            Retry
          </button>
        </div>
      ) : (
        <>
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
              <div className="stat-value">
                {doctor ? (doctor.isAvailable ? "Open" : "Paused") : "Unlinked"}
              </div>
            </div>
          </div>

          {doctor ? (
            <div className="doctor-availability-card">
              <div className="doctor-availability-info">
                <h3>
                  {doctor.name} ({doctor.specialization})
                  <span
                    className={`availability-pill ${doctor.isAvailable ? "available" : "unavailable"}`}
                  >
                    {doctor.isAvailable ? "Available" : "Unavailable"}
                  </span>
                </h3>
                <p>
                  Consultation fee: ₹{doctor.consultationFee} — Control whether
                  patients can book new appointments with you.
                </p>
              </div>
              <button
                type="button"
                className={doctor.isAvailable ? "btn-secondary" : "btn-primary"}
                disabled={togglingAvailability}
                onClick={handleToggleAvailability}
              >
                {togglingAvailability
                  ? "Updating…"
                  : doctor.isAvailable
                    ? "Set Unavailable"
                    : "Set Available"}
              </button>
            </div>
          ) : (
            <div className="alert-box error">
              No Doctor profile is linked to this user name yet. Contact an admin
              to match your account name with a Doctor record.
            </div>
          )}

          {feedback && <p className="alert-box success">{feedback}</p>}
          {actionError && <p className="alert-box error">{actionError}</p>}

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
                    <th>Contact</th>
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
                        <td>{apt.patientId?.name || "Patient"}</td>
                        <td>{apt.patientId?.phone || apt.patientId?.email || "—"}</td>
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
                              disabled={updatingId === apt._id}
                              onClick={() =>
                                handleAdvanceStatus(apt._id, apt.status)
                              }
                            >
                              {updatingId === apt._id ? "Updating…" : actionLabel}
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
        </>
      )}
    </section>
  );
}

export default DoctorPanel;
