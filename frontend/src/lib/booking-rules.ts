/**
 * Pure booking business rules, shared by the UI.
 * The database functions (book_event, cancel_booking, add_seats) enforce the same rules server-side.
 */
export type RuleResult = { ok: true } | { ok: false; reason: string };

export interface EventLike {
  starts_at: string;
  seats_available: number;
  ticket_price: number;
}

export interface BookingLike {
  status: "confirmed" | "cancelled" | string;
  user_id: string;
}

export function hasStarted(event: Pick<EventLike, "starts_at">, now: Date = new Date()): boolean {
  return new Date(event.starts_at).getTime() <= now.getTime();
}

export function isSoldOut(event: Pick<EventLike, "seats_available">): boolean {
  return event.seats_available <= 0;
}

/** Whether the "Book" button is enabled for an event. */
export function canBook(event: EventLike, now: Date = new Date()): RuleResult {
  if (hasStarted(event, now)) return { ok: false, reason: "This event has already started" };
  if (isSoldOut(event)) return { ok: false, reason: "Sold out" };
  return { ok: true };
}

/** Ticket count must be a whole number ≥ 1 and ≤ seats available. */
export function validateTickets(tickets: number, seatsAvailable: number): RuleResult {
  if (!Number.isInteger(tickets) || tickets < 1)
    return { ok: false, reason: "Tickets must be a whole number of at least 1" };
  if (tickets > seatsAvailable)
    return { ok: false, reason: `Only ${seatsAvailable} seats available` };
  return { ok: true };
}

/** Total = ticket price at booking time × tickets, rounded to paise. */
export function totalPrice(ticketPrice: number, tickets: number): number {
  return Math.round(ticketPrice * tickets * 100) / 100;
}

export const FIRST_BOOKING_DISCOUNT_PERCENT = 10;

/** The first successful booking gets 10% off; later bookings pay the full subtotal. */
export function bookingPricing(ticketPrice: number, tickets: number, previousBookingCount: number) {
  const subtotal = totalPrice(ticketPrice, tickets);
  const discountPercent = previousBookingCount === 0 ? FIRST_BOOKING_DISCOUNT_PERCENT : 0;
  const discountAmount = Math.round(subtotal * discountPercent) / 100;
  return {
    subtotal,
    discountPercent,
    discountAmount,
    total: Math.round((subtotal - discountAmount) * 100) / 100,
  };
}

export function canCancel(
  booking: BookingLike,
  event: Pick<EventLike, "starts_at">,
  userId: string,
  now: Date = new Date(),
): RuleResult {
  if (booking.user_id !== userId)
    return { ok: false, reason: "Only the person who booked can cancel" };
  if (booking.status === "cancelled") return { ok: false, reason: "Already cancelled" };
  if (hasStarted(event, now)) return { ok: false, reason: "Event has started" };
  return { ok: true };
}

export function validateSeatsToAdd(seats: number): RuleResult {
  if (!Number.isInteger(seats) || seats < 1)
    return { ok: false, reason: "Seats must be a whole number of at least 1" };
  return { ok: true };
}

export type Attendance = "upcoming" | "attended" | "cancelled";

/** Attendance for a booking: cancelled bookings stay cancelled; confirmed ones count as attended once the event has started. */
export function attendanceStatus(
  booking: Pick<BookingLike, "status">,
  event: Pick<EventLike, "starts_at">,
  now: Date = new Date(),
): Attendance {
  if (booking.status === "cancelled") return "cancelled";
  return hasStarted(event, now) ? "attended" : "upcoming";
}
