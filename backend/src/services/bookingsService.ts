import mongoose from "mongoose";
import {
  BookingModel,
  EventModel,
  type BookingDoc,
  type EventDoc,
  type UserDoc,
} from "../db/models.js";
import { AppError } from "../errors/AppError.js";
import { serializeEvent, type EventRecord } from "./eventsService.js";

export interface BookingRecord {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  unit_price: number;
  total_price: number;
  discount_percent: number;
  discount_amount: number;
  booked_at: string;
  status: "confirmed" | "cancelled";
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

function serializeBooking(doc: BookingDoc): BookingRecord {
  return {
    id: doc._id.toString(),
    user_id: doc.user_id.toString(),
    event_id: doc.event_id.toString(),
    tickets: Number(doc.tickets),
    unit_price: Number(doc.unit_price),
    total_price: Number(doc.total_price),
    discount_percent: Number(doc.discount_percent ?? 0),
    discount_amount: Number(doc.discount_amount ?? 0),
    booked_at: doc.booked_at,
    status: doc.status as "confirmed" | "cancelled",
    cancelled_at: doc.cancelled_at ?? null,
    refund_status: (doc.refund_status as "pending" | "refunded" | null) ?? null,
    refund_amount: doc.refund_amount !== null && doc.refund_amount !== undefined ? Number(doc.refund_amount) : null,
  };
}

export class BookingsService {
  async bookEvent(userId: string, eventId: string, tickets: number): Promise<BookingRecord> {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new AppError("Tickets must be a whole number of at least 1", 400);
    }
    if (!mongoose.isValidObjectId(eventId)) {
      throw new AppError("Event not found", 404);
    }

    const now = new Date().toISOString();
    const event = (await EventModel.findOneAndUpdate(
      { _id: eventId, starts_at: { $gt: now }, seats_available: { $gte: tickets } },
      { $inc: { seats_available: -tickets }, $set: { updated_at: now } },
      { returnDocument: "after" },
    ).lean()) as EventDoc | null;

    if (!event) {
      const existing = (await EventModel.findById(eventId).lean()) as EventDoc | null;
      if (!existing) throw new AppError("Event not found", 404);
      if (new Date(existing.starts_at).getTime() <= Date.now()) {
        throw new AppError("This event has already started", 400);
      }
      throw new AppError(
        existing.seats_available === 0
          ? "Sold out"
          : `Only ${existing.seats_available} seats available`,
        400,
      );
    }

    const prevCount = await BookingModel.countDocuments({ user_id: userId });
    const discountPercent = prevCount === 0 ? 10 : 0;
    const unitPrice = Number(event.ticket_price);
    const subtotal = Math.round(unitPrice * tickets * 100) / 100;
    const discountAmount = Math.round(subtotal * discountPercent) / 100;
    const totalPrice = Math.round((subtotal - discountAmount) * 100) / 100;

    const doc = (await BookingModel.create({
      user_id: userId,
      event_id: eventId,
      tickets,
      unit_price: unitPrice,
      total_price: totalPrice,
      discount_percent: discountPercent,
      discount_amount: discountAmount,
      booked_at: now,
      status: "confirmed",
    })) as BookingDoc;

    return serializeBooking(doc);
  }

  async getMyBookings(userId: string): Promise<BookingWithEvent[]> {
    const docs = (await BookingModel.find({ user_id: userId })
      .sort({ booked_at: -1 })
      .populate("event_id")
      .lean()) as Array<Omit<BookingDoc, "event_id"> & { event_id: EventDoc | mongoose.Types.ObjectId | null }>;

    return docs.map((d) => {
      const ev = d.event_id && typeof d.event_id === "object" && "event_code" in d.event_id
        ? serializeEvent(d.event_id as EventDoc)
        : null;
      return {
        ...serializeBooking({
          ...d,
          event_id: ev ? new mongoose.Types.ObjectId(ev.id) : new mongoose.Types.ObjectId(),
        } as BookingDoc),
        event_id: ev?.id ?? "",
        event: ev,
      };
    });
  }

  async getEventBookings(eventId: string): Promise<EventAttendeeBooking[]> {
    if (!mongoose.isValidObjectId(eventId)) {
      throw new AppError("Event not found", 404);
    }
    const exists = await EventModel.exists({ _id: eventId });
    if (!exists) throw new AppError("Event not found", 404);

    const docs = (await BookingModel.find({ event_id: eventId })
      .sort({ booked_at: -1 })
      .populate("user_id", "name email")
      .lean()) as Array<
      Omit<BookingDoc, "user_id"> & { user_id: Pick<UserDoc, "_id" | "name" | "email"> | null }
    >;

    return docs.map((d) => ({
      id: d._id.toString(),
      user_id: d.user_id?._id?.toString() ?? "",
      user_name: d.user_id?.name ?? "Guest",
      user_email: d.user_id?.email ?? "",
      tickets: Number(d.tickets),
      unit_price: Number(d.unit_price),
      total_price: Number(d.total_price),
      discount_percent: Number(d.discount_percent ?? 0),
      booked_at: d.booked_at,
      status: d.status as "confirmed" | "cancelled",
    }));
  }

  async cancelBooking(userId: string, bookingId: string): Promise<BookingRecord> {
    if (!mongoose.isValidObjectId(bookingId)) {
      throw new AppError("Booking not found", 404);
    }

    const existing = (await BookingModel.findById(bookingId).lean()) as BookingDoc | null;
    if (!existing) throw new AppError("Booking not found", 404);
    if (existing.user_id.toString() !== userId) {
      throw new AppError("Only the person who booked can cancel", 403);
    }
    if (existing.status === "cancelled") {
      throw new AppError("Booking is already cancelled", 400);
    }

    const event = (await EventModel.findById(existing.event_id).lean()) as EventDoc | null;
    if (!event) throw new AppError("Event not found", 404);
    if (new Date(event.starts_at).getTime() <= Date.now()) {
      throw new AppError("Cannot cancel after the event has started", 400);
    }

    const now = new Date().toISOString();
    const cancelled = (await BookingModel.findOneAndUpdate(
      { _id: bookingId, user_id: userId, status: "confirmed" },
      {
        $set: {
          status: "cancelled",
          cancelled_at: now,
          refund_status: "pending",
          refund_amount: existing.total_price,
        },
      },
      { returnDocument: "after" },
    ).lean()) as BookingDoc | null;

    if (!cancelled) {
      throw new AppError("Booking is already cancelled", 400);
    }

    await EventModel.findByIdAndUpdate(existing.event_id, {
      $inc: { seats_available: existing.tickets },
      $set: { updated_at: now },
    });

    return serializeBooking(cancelled);
  }
}
