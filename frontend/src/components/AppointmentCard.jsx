import { formatDate } from "../utils/formatDate";
import "./AppointmentCard.css";

// Colour for each appointment status (used for the status pill).
const statusColors = {
  booked: "#2563eb", // blue
  "checked-in": "#0d9488", // teal
  "in-consultation": "#ea580c", // orange
  completed: "#16a34a", // green
  cancelled: "#6b7280", // grey
};

// Reusable, presentational card: it only shows the props it receives.
// It does not fetch data or change state itself; the parent decides what
// happens on cancel through the onCancel prop.
function AppointmentCard({
  appointmentId,
  appointmentNo,
  doctorName,
  specialization,
  date,
  timeSlot,
  visitType,
  status,
  fee,
  onCancel,
  cancelling,
}) {
  return (
    <article className="appointment-card">
      <div className="appointment-card-header">
        <span className="appointment-no">{appointmentNo}</span>
        <div className="appointment-tags">
          {/* (b) VIDEO tag only for video visits */}
          {visitType === "video" && <span className="video-tag">VIDEO</span>}

          {/* (a) Status pill coloured from the statusColors map */}
          <span
            className="status-pill"
            style={{ backgroundColor: statusColors[status] || "#6b7280" }}
          >
            {status}
          </span>
        </div>
      </div>

      <h3 className="doctor-name">{doctorName}</h3>
      {specialization && <p className="doctor-specialization">{specialization}</p>}

      <dl className="appointment-details">
        <dt>Date</dt>
        <dd>{formatDate(date)}</dd>
        <dt>Time</dt>
        <dd>{timeSlot}</dd>
        <dt>Visit</dt>
        <dd>{visitType}</dd>
        <dt>Fee</dt>
        <dd>₹{fee}</dd>
      </dl>

      {/* (c) Cancel button only while the appointment is still booked */}
      {status === "booked" && (
        <button
          className="cancel-button"
          disabled={cancelling}
          onClick={() => onCancel(appointmentId, appointmentNo)}
        >
          {cancelling ? "Cancelling…" : "Cancel"}
        </button>
      )}
    </article>
  );
}

export default AppointmentCard;
