const { EventEmitter } = require("events");

class AppointmentEventEmitter extends EventEmitter {}

// Single shared event emitter instance across the backend process.
const appointmentEvents = new AppointmentEventEmitter();

module.exports = appointmentEvents;
