import { splitFollowUp } from "@/lib/leads-format";

const DAY_MS = 24 * 60 * 60_000;

/** A Nepal day `days` from today, as YYYY-MM-DD. */
export function dayFromNow(days: number) {
  return splitFollowUp(new Date(Date.now() + days * DAY_MS).toISOString()).date;
}

/** Nepal date and time (HH:MM) `minutes` from now; negative is in the past. */
export function minutesFromNow(minutes: number) {
  return splitFollowUp(new Date(Date.now() + minutes * 60_000).toISOString());
}

/** The days people pick most for a follow-up. */
export const DAY_CHIPS = [
  { label: "Today", days: 0 },
  { label: "Tomorrow", days: 1 },
  { label: "In 3 days", days: 3 },
  { label: "Next week", days: 7 },
];

/** Office hours, every two hours. */
export const TIME_CHIPS = [
  { label: "10 AM", time: "10:00" },
  { label: "12 PM", time: "12:00" },
  { label: "2 PM", time: "14:00" },
  { label: "4 PM", time: "16:00" },
  { label: "6 PM", time: "18:00" },
];

/** Common next steps after a call; a tap fills the field. */
export const NEXT_ACTIONS = [
  "Call back",
  "Send fee details",
  "Send course details",
  "Invite to the office",
  "Book a demo class",
];

/** Common reasons for a follow-up; a tap fills the field. */
export const FOLLOW_UP_PURPOSES = [
  "Call back",
  "Discuss the fee",
  "Send course details",
  "Office visit",
  "Payment reminder",
];
