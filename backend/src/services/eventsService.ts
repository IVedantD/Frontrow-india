import mongoose from "mongoose";
import { EventModel, type EventDoc } from "../db/models.js";
import { AppError } from "../errors/AppError.js";

export type EventCategory =
  | "concert"
  | "conference"
  | "sports"
  | "theatre"
  | "comedy"
  | "festival";

export interface EventRecord {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  city: string;
  category: EventCategory;
  starts_at: string;
  ticket_price: number;
  seats_available: number;
  description: string;
  image_url: string | null;
  is_featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface CreateEventInput {
  event_code: string;
  name: string;
  venue: string;
  city?: string;
  category: EventCategory;
  starts_at: string;
  ticket_price: number;
  seats_available: number;
  description?: string;
  image_url?: string | null;
  is_featured?: boolean;
}

export interface SearchEventsFilters {
  q?: string;
  category?: string;
  city?: string;
  from?: string;
  to?: string;
  minPrice?: number;
  maxPrice?: number;
}

export function serializeEvent(doc: EventDoc): EventRecord {
  return {
    id: doc._id.toString(),
    event_code: doc.event_code,
    name: doc.name,
    venue: doc.venue,
    city: doc.city ?? "",
    category: doc.category as EventCategory,
    starts_at: doc.starts_at,
    ticket_price: Number(doc.ticket_price),
    seats_available: Number(doc.seats_available),
    description: doc.description ?? "",
    image_url: doc.image_url ?? null,
    is_featured: Boolean(doc.is_featured),
    created_at: doc.created_at,
    updated_at: doc.updated_at,
  };
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export class EventsService {
  async listUpcoming(includePast = false): Promise<EventRecord[]> {
    const query = includePast ? {} : { starts_at: { $gt: new Date().toISOString() } };
    const docs = (await EventModel.find(query).sort({ starts_at: 1 }).lean()) as EventDoc[];
    return docs.map(serializeEvent);
  }

  async listPast(): Promise<EventRecord[]> {
    const docs = (await EventModel.find({ starts_at: { $lt: new Date().toISOString() } })
      .sort({ starts_at: -1 })
      .lean()) as EventDoc[];
    return docs.map(serializeEvent);
  }

  async search(filters: SearchEventsFilters): Promise<EventRecord[]> {
    const filter: Record<string, unknown> = {};
    const startsAt: Record<string, string> = {};

    startsAt.$gte = filters.from
      ? new Date(filters.from).toISOString()
      : new Date().toISOString();

    if (filters.to) {
      const end = filters.to.includes("T") ? filters.to : `${filters.to}T23:59:59.999Z`;
      startsAt.$lte = new Date(end).toISOString();
    }
    filter.starts_at = startsAt;

    if (filters.q?.trim()) {
      const rx = new RegExp(escapeRegex(filters.q.trim()), "i");
      filter.$or = [{ name: rx }, { venue: rx }, { city: rx }, { event_code: rx }];
    }

    if (filters.category) filter.category = filters.category;
    if (filters.city) filter.city = filters.city;

    if (
      (filters.minPrice !== undefined && !Number.isNaN(filters.minPrice)) ||
      (filters.maxPrice !== undefined && !Number.isNaN(filters.maxPrice))
    ) {
      const price: Record<string, number> = {};
      if (filters.minPrice !== undefined && !Number.isNaN(filters.minPrice)) {
        price.$gte = filters.minPrice;
      }
      if (filters.maxPrice !== undefined && !Number.isNaN(filters.maxPrice)) {
        price.$lte = filters.maxPrice;
      }
      filter.ticket_price = price;
    }

    const docs = (await EventModel.find(filter).sort({ starts_at: 1 }).lean()) as EventDoc[];
    return docs.map(serializeEvent);
  }

  async getById(id: string): Promise<EventRecord> {
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError("Event not found", 404);
    }
    const doc = (await EventModel.findById(id).lean()) as EventDoc | null;
    if (!doc) throw new AppError("Event not found", 404);
    return serializeEvent(doc);
  }

  async create(input: CreateEventInput): Promise<EventRecord> {
    const code = input.event_code.trim().toUpperCase();
    const dup = await EventModel.findOne({ event_code: code }).lean();
    if (dup) {
      throw new AppError("An event with this code already exists", 409);
    }

    const now = new Date().toISOString();
    const doc = (await EventModel.create({
      event_code: code,
      name: input.name.trim(),
      venue: input.venue.trim(),
      city: (input.city ?? "").trim(),
      category: input.category,
      starts_at: new Date(input.starts_at).toISOString(),
      ticket_price: input.ticket_price,
      seats_available: input.seats_available,
      description: (input.description ?? "").trim(),
      image_url: input.image_url ?? null,
      is_featured: Boolean(input.is_featured),
      created_at: now,
      updated_at: now,
    })) as EventDoc;

    return serializeEvent(doc);
  }

  async update(id: string, patch: Partial<CreateEventInput>): Promise<EventRecord> {
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError("Event not found", 404);
    }
    const existing = (await EventModel.findById(id).lean()) as EventDoc | null;
    if (!existing) throw new AppError("Event not found", 404);

    if (patch.event_code !== undefined) {
      const code = patch.event_code.trim().toUpperCase();
      const dup = await EventModel.findOne({ event_code: code, _id: { $ne: id } }).lean();
      if (dup) {
        throw new AppError("An event with this code already exists", 409);
      }
    }

    const update: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (patch.event_code !== undefined) update.event_code = patch.event_code.trim().toUpperCase();
    if (patch.name !== undefined) update.name = patch.name.trim();
    if (patch.venue !== undefined) update.venue = patch.venue.trim();
    if (patch.city !== undefined) update.city = patch.city.trim();
    if (patch.category !== undefined) update.category = patch.category;
    if (patch.starts_at !== undefined) update.starts_at = new Date(patch.starts_at).toISOString();
    if (patch.ticket_price !== undefined) update.ticket_price = patch.ticket_price;
    if (patch.seats_available !== undefined) update.seats_available = patch.seats_available;
    if (patch.description !== undefined) update.description = patch.description.trim();
    if (patch.image_url !== undefined) update.image_url = patch.image_url;
    if (patch.is_featured !== undefined) update.is_featured = Boolean(patch.is_featured);

    const updated = (await EventModel.findByIdAndUpdate(
      id,
      { $set: update },
      { returnDocument: "after" },
    ).lean()) as EventDoc | null;
    if (!updated) throw new AppError("Event not found", 404);
    return serializeEvent(updated);
  }

  async delete(id: string): Promise<void> {
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError("Event not found", 404);
    }
    const deleted = await EventModel.findByIdAndDelete(id).lean();
    if (!deleted) throw new AppError("Event not found", 404);
  }

  async addSeats(id: string, seats: number): Promise<EventRecord> {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new AppError("Seats must be a whole number of at least 1", 400);
    }
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError("Event not found", 404);
    }
    const updated = (await EventModel.findByIdAndUpdate(
      id,
      { $inc: { seats_available: seats }, $set: { updated_at: new Date().toISOString() } },
      { returnDocument: "after" },
    ).lean()) as EventDoc | null;
    if (!updated) throw new AppError("Event not found", 404);
    return serializeEvent(updated);
  }
}
