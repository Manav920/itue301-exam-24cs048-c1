// Formats a date as DD/MM/YYYY.
// Appointment dates are stored at UTC midnight, so UTC getters are used
// to avoid the date shifting by one day in some time zones.
export function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";

  const day = String(date.getUTCDate()).padStart(2, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const year = date.getUTCFullYear();
  return `${day}/${month}/${year}`;
}
