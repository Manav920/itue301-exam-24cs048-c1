import "./StatusBadge.css";

// Colour for each appointment status (exam requirement: colour-map object).
const statusColors = {
  booked: "#2563eb", // blue
  "checked-in": "#0d9488", // teal
  "in-consultation": "#ea580c", // orange
  completed: "#16a34a", // green
  cancelled: "#6b7280", // grey
};

// Reusable coloured pill showing an appointment status.
function StatusBadge({ status }) {
  return (
    <span className="status-pill" style={{ backgroundColor: statusColors[status] || "#6b7280" }}>
      {status}
    </span>
  );
}

export default StatusBadge;
