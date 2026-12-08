import { useEffect, useState } from "react";
import StatusBadge from "../components/StatusBadge";
import { formatDate } from "../utils/formatDate";
import { fetchDoctors } from "../services/doctorService";
import {
  fetchAllAppointments,
  fetchAllUsers,
} from "../services/adminService";
import { getApiErrorMessage } from "../services/api";
import "./AdminPanel.css";

function AdminPanel() {
  const [users, setUsers] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadAdminData() {
    setLoading(true);
    setError("");
    try {
      const [usersRes, doctorsRes, appointmentsRes] = await Promise.all([
        fetchAllUsers(),
        fetchDoctors(),
        fetchAllAppointments(),
      ]);
      setUsers(usersRes.data || []);
      setDoctors(doctorsRes.data || []);
      setAppointments(appointmentsRes.data || []);
    } catch (err) {
      setError(getApiErrorMessage(err, "Failed to load admin dashboard data."));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadAdminData();
  }, []);

  const availableDoctors = doctors.filter((d) => d.isAvailable).length;
  const completedAppointments = appointments.filter(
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

      {loading ? (
        <div className="state-box">Loading clinic overview…</div>
      ) : error ? (
        <div className="state-box error">
          <p>{error}</p>
          <button type="button" className="btn-secondary" onClick={loadAdminData}>
            Retry
          </button>
        </div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Registered Users</div>
              <div className="stat-value">{users.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Doctors Available</div>
              <div className="stat-value">
                {availableDoctors} / {doctors.length}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Total Appointments</div>
              <div className="stat-value">{appointments.length}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Completed Visits</div>
              <div className="stat-value">{completedAppointments}</div>
            </div>
          </div>

          <h3>Registered Users ({users.length})</h3>
          {users.length === 0 ? (
            <div className="state-box">No users found.</div>
          ) : (
            <div className="table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th>Role</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user._id}>
                      <td>{user.name}</td>
                      <td>{user.email}</td>
                      <td>{user.phone || "—"}</td>
                      <td>{user.role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <h3>Doctors ({doctors.length})</h3>
          {doctors.length === 0 ? (
            <div className="state-box">No doctors found.</div>
          ) : (
            <div className="table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Specialization</th>
                    <th>Fee</th>
                    <th>Available</th>
                  </tr>
                </thead>
                <tbody>
                  {doctors.map((doctor) => (
                    <tr key={doctor._id}>
                      <td>{doctor.name}</td>
                      <td>{doctor.specialization}</td>
                      <td>₹{doctor.consultationFee}</td>
                      <td>{doctor.isAvailable ? "Yes" : "No"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <h3>All Appointments ({appointments.length})</h3>
          {appointments.length === 0 ? (
            <div className="state-box">No appointments found.</div>
          ) : (
            <div className="table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>No.</th>
                    <th>Patient</th>
                    <th>Doctor</th>
                    <th>Date</th>
                    <th>Slot</th>
                    <th>Visit</th>
                    <th>Fee</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map((apt) => (
                    <tr key={apt._id}>
                      <td>{apt.appointmentNo}</td>
                      <td>{apt.patientId?.name || "Patient"}</td>
                      <td>{apt.doctorId?.name || "Doctor"}</td>
                      <td>{formatDate(apt.date)}</td>
                      <td>{apt.timeSlot}</td>
                      <td>{apt.visitType}</td>
                      <td>₹{apt.fee}</td>
                      <td>
                        <StatusBadge status={apt.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}

export default AdminPanel;
