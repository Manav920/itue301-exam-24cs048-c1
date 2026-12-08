import SampleDataNotice from "../components/SampleDataNotice";
import StatusBadge from "../components/StatusBadge";
import { formatDate } from "../utils/formatDate";
// TEMPORARY: there is no admin API yet (e.g. GET /api/v1/users).
import { TEMP_USERS, TEMP_DOCTORS, TEMP_APPOINTMENTS } from "../data/tempSampleData";
import "./AdminPanel.css";

// Admin dashboard: read-only overview of users, doctors and appointments.
function AdminPanel() {
  return (
    <section className="admin-panel">
      <h2>Admin Dashboard</h2>
      <SampleDataNotice>
        No admin API exists yet. These tables show temporary sample data until
        admin endpoints are added to the backend.
      </SampleDataNotice>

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
