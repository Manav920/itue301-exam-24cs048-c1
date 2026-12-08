import { useState } from "react";
import { TIME_SLOTS, VISIT_TYPES } from "../constants";
import { calculateFee } from "../utils/calculateFee";
// TEMPORARY: replaced by GET /api/v1/doctors in Task 2.
import { TEMP_DOCTORS } from "../data/tempSampleData";
import "./BookAppointmentPage.css";

// Today's date as YYYY-MM-DD (used to block past dates in the date picker).
function getTodayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function BookAppointmentPage() {
  // Controlled inputs: each field's value lives in React state.
  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("");
  const [visitType, setVisitType] = useState("in-person");
  const [message, setMessage] = useState("");

  const doctors = TEMP_DOCTORS;

  // Derived values: calculated during every render, NOT stored in state.
  // When doctorId or visitType changes, React re-renders and the fee updates.
  const selectedDoctor = doctors.find((doctor) => doctor._id === doctorId);
  const payableFee = selectedDoctor
    ? calculateFee(selectedDoctor.consultationFee, visitType)
    : 0;

  function handleSubmit(event) {
    event.preventDefault(); // stop the browser from reloading the page

    if (!doctorId || !date || !timeSlot) {
      setMessage("Please select a doctor, date and time slot.");
      return;
    }

    // TEMPORARY: the real POST /api/v1/appointments call is added in Task 2.
    setMessage(
      `Form is valid: ${selectedDoctor.name}, ${date} at ${timeSlot} (${visitType}), ₹${payableFee}. ` +
        "Booking will be sent to the server once the API is connected."
    );
  }

  return (
    <section>
      <div className="page-header">
        <div>
          <h2>Book Appointment</h2>
          <p className="page-subtitle">
            Choose an available doctor, date, time slot, and visit type.
          </p>
        </div>
      </div>

      <form className="booking-form" onSubmit={handleSubmit}>
        <label>
          Doctor
          <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
            <option value="">-- Select a doctor --</option>
            {doctors.map((doctor) => (
              <option key={doctor._id} value={doctor._id} disabled={!doctor.isAvailable}>
                {doctor.name} ({doctor.specialization}) – ₹{doctor.consultationFee}
                {!doctor.isAvailable && " – unavailable"}
              </option>
            ))}
          </select>
        </label>

        <label>
          Date
          <input
            type="date"
            value={date}
            min={getTodayString()}
            onChange={(e) => setDate(e.target.value)}
          />
        </label>

        <label>
          Time slot
          <select value={timeSlot} onChange={(e) => setTimeSlot(e.target.value)}>
            <option value="">-- Select a time --</option>
            {TIME_SLOTS.map((slot) => (
              <option key={slot} value={slot}>
                {slot}
              </option>
            ))}
          </select>
        </label>

        <fieldset className="visit-type">
          <legend>Visit type</legend>
          {VISIT_TYPES.map((type) => (
            <label key={type} className="radio-label">
              <input
                type="radio"
                name="visitType"
                value={type}
                checked={visitType === type}
                onChange={(e) => setVisitType(e.target.value)}
              />
              {type === "video" ? "Video (20% off)" : "In-person"}
            </label>
          ))}
        </fieldset>

        <p className="payable-fee">
          Payable fee: <strong>₹{payableFee}</strong>
        </p>

        <button type="submit" className="primary-button">
          Book Appointment
        </button>

        {message && <p className="form-message">{message}</p>}
      </form>
    </section>
  );
}

export default BookAppointmentPage;
