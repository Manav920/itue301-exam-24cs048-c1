import SampleDataNotice from "../components/SampleDataNotice";
import StatusBadge from "../components/StatusBadge";
import { formatDate } from "../utils/formatDate";
// TEMPORARY: there is no admin API yet (e.g. GET /api/v1/users).
import { TEMP_USERS, TEMP_DOCTORS, TEMP_APPOINTMENTS } from "../data/tempSampleData";
import "./AdminPanel.css";

// Admin dashboard: read-only overview of users, doctors and appointments.
function AdminPanel() {
  const availableDoctors = TEMP_DOCTORS.filter((d) => d.isAvailable).length;
  const completedAppointments = TEMP_APPOINTMENTS.filter(
    (a) => a.status === "completed"
  ).length;

  return (
    <section className="admin-panel">
      <div className="page-header">
        <div>
          <h2>Admin Dashboard</h2>
          <p className="page-subtitle">
            Clinic-wide overview of registered users, doctors, and appointments.
          </p>
        </div>
      </div>

      <SampleDataNotice>
        Pending backend APIs: no admin endpoints exist yet for listing users or
        all appointments (<code>GET /api/v1/doctors</code> exists and will
        connect in Task 5). Displaying temporary sample data.
      </SampleDataNotice>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">Registered Users</div>
          <div className="stat-value">{TEMP_USERS.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Doctors Available</div>
          <div className="stat-value">
            {availableDoctors} / {TEMP_DOCTORS.length}
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Total Appointments</div>
          <div className="stat-value">{TEMP_APPOINTMENTS.length}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">Completed Visits</div>
          <div className="stat-value">{completedAppointments}</div>
        </div>
      </div>

      <h3>Registered users ({TEMP_USERS.length})</h3>
      <div className="table-wrapper">
        <table className="admin-table">
          <thead>
            <tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th></tr>
          </thead>
          <tbody>
            {TEMP_USERS.map((user) => (
              <tr key={user._id}>
                <td>{user.name}</td><td>{user.email}</td><td>{user.phone}</td><td>{user.role}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>Doctors ({TEMP_DOCTORS.length})</h3>
      <div className="table-wrapper">
        <table className="admin-table">
          <thead>
            <tr><th>Name</th><th>Specialization</th><th>Fee</th><th>Available</th></tr>
          </thead>
          <tbody>
            {TEMP_DOCTORS.map((doctor) => (
              <tr key={doctor._id}>
                <td>{doctor.name}</td><td>{doctor.specialization}</td>
                <td>₹{doctor.consultationFee}</td><td>{doctor.isAvailable ? "Yes" : "No"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>All appointments ({TEMP_APPOINTMENTS.length})</h3>
      <div className="table-wrapper">
        <table className="admin-table">
          <thead>
            <tr><th>No.</th><th>Patient</th><th>Doctor</th><th>Date</th><th>Slot</th><th>Fee</th><th>Status</th></tr>
          </thead>
          <tbody>
            {TEMP_APPOINTMENTS.map((apt) => (
              <tr key={apt._id}>
                <td>{apt.appointmentNo}</td><td>{apt.patientName}</td><td>{apt.doctorName}</td>
                <td>{formatDate(apt.date)}</td><td>{apt.timeSlot}</td><td>₹{apt.fee}</td>
                <td><StatusBadge status={apt.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default AdminPanel;
