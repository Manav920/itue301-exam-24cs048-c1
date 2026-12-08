import { useState } from "react";
import AppointmentCard from "../components/AppointmentCard";
// TEMPORARY: replaced by GET /api/v1/appointments/my in Task 2.
import { TEMP_APPOINTMENTS } from "../data/tempSampleData";

function MyAppointmentsPage() {
  const [appointments, setAppointments] = useState(TEMP_APPOINTMENTS);

  // Called by AppointmentCard with the appointment number.
  // TEMPORARY: updates the status locally only. In Task 2 this will call
  // PATCH /api/v1/appointments/:id/cancel and use the server's response.
  function handleCancel(appointmentNo) {
    setAppointments((current) =>
      current.map((appointment) =>
        appointment.appointmentNo === appointmentNo
          ? { ...appointment, status: "cancelled" }
          : appointment
      )
    );
  }

  const activeCount = appointments.filter((a) =>
    ["booked", "checked-in", "in-consultation"].includes(a.status)
  ).length;

  return (
    <section>
      <div className="page-header">
        <div>
          <h2>My Appointments</h2>
          <p className="page-subtitle">
            View your scheduled visits, consultation details, and cancel upcoming bookings.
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

      {appointments.length === 0 ? (
        <div className="state-box">You have no appointments yet.</div>
      ) : (
        <div className="appointment-list">
          {appointments.map((appointment) => (
            <AppointmentCard
              key={appointment._id}
              appointmentNo={appointment.appointmentNo}
              doctorName={appointment.doctorName}
              date={appointment.date}
              timeSlot={appointment.timeSlot}
              visitType={appointment.visitType}
              status={appointment.status}
              fee={appointment.fee}
              onCancel={handleCancel}
            />
          ))}
        </div>
      )}
    </section>
  );
}

export default MyAppointmentsPage;
