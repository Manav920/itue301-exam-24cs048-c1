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

  return (
    <section>
      <h2>My Appointments</h2>

      {appointments.length === 0 ? (
        <p>You have no appointments yet.</p>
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
