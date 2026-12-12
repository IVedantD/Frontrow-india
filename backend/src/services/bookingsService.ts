import crypto from "node:crypto";
import type { DbInstance } from "../db/database.js";
import { AppError } from "../errors/AppError.js";
import type { EventRecord } from "./eventsService.js";

export interface BookingRecord {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  unit_price: number;
  total_price: number;
  booked_at: string;
  status: "confirmed" | "cancelled";
  discount_percent: number;
  discount_amount: number;
  cancelled_at: string | null;
  refund_status: "pending" | "refunded" | null;
  refund_amount: number | null;
}

export interface BookingWithEvent extends BookingRecord {
  event: EventRecord | null;
}

export interface EventAttendeeBooking {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  tickets: number;
  unit_price: number;
  total_price: number;
  discount_percent: number;
  booked_at: string;
  status: "confirmed" | "cancelled";
}

export class BookingsService {
  constructor(private db: DbInstance) {}

  bookEvent(userId: string, eventId: string, tickets: number): BookingRecord {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new AppError("Tickets must be a whole number of at least 1", 400);
    }

    const tx = this.db.transaction(() => {
      const event = this.db.prepare("SELECT * FROM events WHERE id = ?").get(eventId) as
        | EventRecord
        | undefined;
      if (!event) {
        throw new AppError("Event not found", 404);
      }
      if (new Date(event.starts_at).getTime() <= Date.now()) {
        throw new AppError("This event has already started", 400);
      }

      const now = new Date().toISOString();
      const updated = this.db
        .prepare(
          "UPDATE events SET seats_available = seats_available - ?, updated_at = ? WHERE id = ? AND seats_available >= ?",
        )
        .run(tickets, now, eventId, tickets);

      if (updated.changes === 0) {
        throw new AppError(
          event.seats_available === 0
            ? "Sold out"
            : `Only ${event.seats_available} seats available`,
          400,
        );
      }

      const bookingId = crypto.randomUUID();
      const unitPrice = Number(event.ticket_price);
      const prevRow = this.db
        .prepare("SELECT COUNT(*) as count FROM bookings WHERE user_id = ?")
        .get(userId) as { count: number };
      const discountPercent = prevRow.count === 0 ? 10 : 0;
      const subtotal = Math.round(unitPrice * tickets * 100) / 100;
      const discountAmount = Math.round(subtotal * discountPercent) / 100;
      const totalPrice = Math.round((subtotal - discountAmount) * 100) / 100;

      this.db
        .prepare(
          `INSERT INTO bookings (
            id, user_id, event_id, tickets, unit_price, total_price, discount_percent, discount_amount, booked_at, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed')`,
        )
        .run(
          bookingId,
          userId,
          eventId,
          tickets,
          unitPrice,
          totalPrice,
          discountPercent,
          discountAmount,
          now,
        );

      return this.db.prepare("SELECT * FROM bookings WHERE id = ?").get(bookingId) as BookingRecord;
    });

    return tx();
  }

  getMyBookings(userId: string): BookingWithEvent[] {
    const bookings = this.db
      .prepare("SELECT * FROM bookings WHERE user_id = ? ORDER BY booked_at DESC")
      .all(userId) as BookingRecord[];

    const eventStmt = this.db.prepare("SELECT * FROM events WHERE id = ?");
    return bookings.map((b) => ({
      ...b,
      event: (eventStmt.get(b.event_id) as EventRecord | undefined) ?? null,
    }));
  }

  getEventBookings(eventId: string): EventAttendeeBooking[] {
    const exists = this.db.prepare("SELECT id FROM events WHERE id = ?").get(eventId);
    if (!exists) {
      throw new AppError("Event not found", 404);
    }
    return this.db
      .prepare(
        `SELECT b.id, b.user_id, u.name AS user_name, u.email AS user_email,
                b.tickets, b.unit_price, b.total_price, b.discount_percent,
                b.booked_at, b.status
         FROM bookings b
         JOIN users u ON u.id = b.user_id
         WHERE b.event_id = ?
         ORDER BY b.booked_at DESC`,
      )
      .all(eventId) as EventAttendeeBooking[];
  }

  cancelBooking(userId: string, bookingId: string): BookingRecord {
    const tx = this.db.transaction(() => {
      const booking = this.db.prepare("SELECT * FROM bookings WHERE id = ?").get(bookingId) as
        | BookingRecord
        | undefined;
      if (!booking) {
        throw new AppError("Booking not found", 404);
      }
      if (booking.user_id !== userId) {
        throw new AppError("Only the person who booked can cancel", 403);
      }
      if (booking.status === "cancelled") {
        throw new AppError("Booking is already cancelled", 400);
      }

      const event = this.db.prepare("SELECT * FROM events WHERE id = ?").get(booking.event_id) as
        | EventRecord
        | undefined;
      if (!event) {
        throw new AppError("Event not found", 404);
      }
      if (new Date(event.starts_at).getTime() <= Date.now()) {
        throw new AppError("Cannot cancel after the event has started", 400);
      }

      const now = new Date().toISOString();
      this.db
        .prepare(
          `UPDATE bookings
           SET status = 'cancelled', cancelled_at = ?, refund_status = 'pending', refund_amount = total_price
           WHERE id = ?`,
        )
        .run(now, bookingId);

      this.db
        .prepare("UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ?")
        .run(booking.tickets, now, booking.event_id);

      return this.db.prepare("SELECT * FROM bookings WHERE id = ?").get(bookingId) as BookingRecord;
    });

    return tx();
  }
}

