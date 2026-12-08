import { useEffect, useState } from "react";
import AppointmentCard from "../components/AppointmentCard";
import {
  cancelAppointment,
  fetchMyAppointments,
} from "../services/appointmentService";
import { getApiErrorMessage } from "../services/api";

const STATUS_OPTIONS = [
  { value: "all", label: "All" },
  { value: "booked", label: "Booked" },
  { value: "checked-in", label: "Checked-in" },
  { value: "in-consultation", label: "In-consultation" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
];

const VISIT_OPTIONS = [
  { value: "all", label: "All" },
  { value: "in-person", label: "In-person" },
  { value: "video", label: "Video" },
];

function MyAppointmentsPage() {
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [statusFilter, setStatusFilter] = useState("all");
  const [visitFilter, setVisitFilter] = useState("all");

  const [cancellingId, setCancellingId] = useState(null);
  const [actionMessage, setActionMessage] = useState("");
  const [actionError, setActionError] = useState("");

  async function loadAppointments() {
    setLoading(true);
    setError("");
    try {
      const res = await fetchMyAppointments();
      setAppointments(res.data || []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load your appointments."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAppointments();
  }, []);

  async function handleCancel(appointmentId, appointmentNo) {
    setActionMessage("");
    setActionError("");

    const confirmed = window.confirm(
      `Are you sure you want to cancel appointment ${appointmentNo}?`
    );
    if (!confirmed) return;

    setCancellingId(appointmentId);
    try {
      const res = await cancelAppointment(appointmentId);
      const updated = res.data;
      setAppointments((current) =>
        current.map((apt) => (apt._id === updated._id ? updated : apt))
      );
      setActionMessage(`Appointment ${updated.appointmentNo} has been cancelled.`);
    } catch (err) {
      setActionError(getApiErrorMessage(err, "Could not cancel appointment."));
    } finally {
      setCancellingId(null);
    }
  }

  // Filters operate strictly on the already-fetched frontend array (no extra API call).
  const filteredAppointments = appointments.filter((apt) => {
    const matchesStatus = statusFilter === "all" || apt.status === statusFilter;
    const matchesVisit = visitFilter === "all" || apt.visitType === visitFilter;
    return matchesStatus && matchesVisit;
  });

  const activeCount = appointments.filter((a) =>
    ["booked", "checked-in", "in-consultation"].includes(a.status)
  ).length;

  return (
    <section>
      <div className="page-header">
        <div>
          <h2>My Appointments</h2>
          <p className="page-subtitle">
            View your scheduled visits, filter by status or visit type, and cancel upcoming bookings.
          </p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Total Appointments</div>
          <div className="stat-value">{appointments.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Active / Upcoming</div>
          <div className="stat-value">{activeCount}</div>
        </div>
      </div>

      {!loading && !error && appointments.length > 0 && (
        <div className="filter-bar">
          <div className="filter-group">
            <label htmlFor="status-filter">Status</label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              {STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="visit-filter">Visit Type</label>
            <select
              id="visit-filter"
              value={visitFilter}
              onChange={(e) => setVisitFilter(e.target.value)}
            >
              {VISIT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {actionMessage && <p className="alert-box success">{actionMessage}</p>}
      {actionError && <p className="alert-box error">{actionError}</p>}

      {loading ? (
        <div className="state-box">Loading your appointments…</div>
      ) : error ? (
        <div className="state-box error">
          <p>{error}</p>
          <button type="button" className="btn-secondary" onClick={loadAppointments}>
            Retry
          </button>
        </div>
      ) : appointments.length === 0 ? (
        <div className="state-box">You have no appointments yet.</div>
      ) : filteredAppointments.length === 0 ? (
        <div className="state-box">No appointments match the selected filters.</div>
      ) : (
        <div className="appointment-list">
          {filteredAppointments.map((appointment) => (
            <AppointmentCard
              key={appointment._id}
              appointmentId={appointment._id}
              appointmentNo={appointment.appointmentNo}
              doctorName={appointment.doctorId?.name || "Doctor"}
              specialization={appointment.doctorId?.specialization}
              date={appointment.date}
              timeSlot={appointment.timeSlot}
              visitType={appointment.visitType}
              status={appointment.status}
              fee={appointment.fee}
              cancelling={cancellingId === appointment._id}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default MyAppointmentsPage;
