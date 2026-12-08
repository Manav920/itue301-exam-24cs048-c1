const appointmentEvents = require("../events/appointmentEvents");

const REMINDER_DELAY_MS = 2000;
let registered = false;

// Registers the appointment-booked listener once per server process.
function registerReminderListener() {
  if (registered) return;
  registered = true;

  appointmentEvents.on("appointment-booked", (payload = {}) => {
    try {
      const { appointmentNo, doctorName, date, timeSlot } = payload;
      const startTimestamp = new Date().toISOString();
      console.log(`[REMINDER] start - ${startTimestamp} - ${appointmentNo}`);

      setTimeout(() => {
        try {
          const doneTimestamp = new Date().toISOString();
          console.log(
            `[REMINDER] done - ${doneTimestamp} - ${appointmentNo} (${doctorName || "Doctor"}, ${date ? new Date(date).toISOString().slice(0, 10) : ""}, ${timeSlot || ""})`
          );
        } catch (err) {
          console.error(`[REMINDER] error - ${err.message}`);
        }
      }, REMINDER_DELAY_MS);
    } catch (err) {
      console.error(`[REMINDER] error - ${err.message}`);
    }
  });

  // Prevent unhandled EventEmitter error events from crashing the process.
  appointmentEvents.on("error", (err) => {
    console.error(`[REMINDER] emitter error - ${err.message}`);
  });
}

module.exports = { registerReminderListener, REMINDER_DELAY_MS };
