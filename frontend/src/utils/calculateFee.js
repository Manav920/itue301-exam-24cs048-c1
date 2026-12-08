import { VIDEO_FEE_RATE } from "../constants";

// Returns the payable fee for a visit.
// in-person -> full consultation fee
// video     -> 80% of the fee, rounded to the nearest rupee (e.g. 500 -> 400)
export function calculateFee(consultationFee, visitType) {
  if (visitType === "video") {
    return Math.round(consultationFee * VIDEO_FEE_RATE);
  }
  return consultationFee;
}
