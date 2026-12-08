import { useEffect, useState } from "react";
import { TIME_SLOTS, VISIT_TYPES } from "../constants";
import { calculateFee } from "../utils/calculateFee";
import { fetchDoctors } from "../services/doctorService";
import { bookAppointment } from "../services/appointmentService";
import { getApiErrorMessage } from "../services/api";
import "./BookAppointmentPage.css";

// Today's date as YYYY-MM-DD (used to block past dates in the date picker).
function getTodayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function BookAppointmentPage() {
  const [doctors, setDoctors] = useState([]);
  const [loadingDoctors, setLoadingDoctors] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [doctorId, setDoctorId] = useState("");
  const [date, setDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("");
  const [visitType, setVisitType] = useState("in-person");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [bookedResult, setBookedResult] = useState(null);

  async function loadDoctors() {
    setLoadingDoctors(true);
    setLoadError("");
    try {
      const res = await fetchDoctors();
      setDoctors(res.data || []);
    } catch (err) {
      setLoadError(getApiErrorMessage(err, "Failed to load doctors."));
    } finally {
      setLoadingDoctors(false);
    }
  }

  useEffect(() => {
    loadDoctors();
  }, []);

  const selectedDoctor = doctors.find((doctor) => doctor._id === doctorId);
  const estimatedFee = selectedDoctor
    ? calculateFee(selectedDoctor.consultationFee, visitType)
    : 0;

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError("");
    setBookedResult(null);

    if (!doctorId || !date || !timeSlot) {
      setSubmitError("Please select a doctor, date, and time slot.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await bookAppointment({ doctorId, date, timeSlot, visitType });
      // Use the backend response as the authoritative source for appointmentNo & fee.
      setBookedResult(res.data);
      setTimeSlot("");
    } catch (err) {
      setSubmitError(getApiErrorMessage(err, "Could not book appointment."));
    } finally {
      setSubmitting(false);
    }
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

      {loadingDoctors ? (
        <div className="state-box">Loading available doctors…</div>
      ) : loadError ? (
        <div className="state-box error">
          <p>{loadError}</p>
          <button type="button" className="btn-secondary" onClick={loadDoctors}>
            Retry
          </button>
        </div>
      ) : doctors.length === 0 ? (
        <div className="state-box">No doctors are currently listed.</div>
      ) : (
        <form className="booking-form" onSubmit={handleSubmit}>
          <label>
            Doctor
            <select value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
              <option value="">-- Select a doctor --</option>
              {doctors.map((doctor) => (
                <option
                  key={doctor._id}
                  value={doctor._id}
                  disabled={!doctor.isAvailable}
                >
                  {doctor.name} ({doctor.specialization}) – ₹{doctor.consultationFee}
                  {!doctor.isAvailable ? " – Unavailable" : ""}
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
            Estimated fee: <strong>₹{estimatedFee}</strong>
          </p>

          <button type="submit" className="primary-button" disabled={submitting}>
            {submitting ? "Booking…" : "Book Appointment"}
          </button>

          {submitError && <p className="alert-box error">{submitError}</p>}

          {bookedResult && (
            <div className="alert-box success">
              <strong>Appointment booked!</strong> Reference:{" "}
              <code>{bookedResult.appointmentNo}</code> —{" "}
              {bookedResult.doctorId?.name || selectedDoctor?.name} on{" "}
              {bookedResult.timeSlot} ({bookedResult.visitType}), Fee: ₹
              {bookedResult.fee}.
            </div>
          )}
        </form>
      )}
    </section>
  );
}

export default BookAppointmentPage;
