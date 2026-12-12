import crypto from "node:crypto";
import type { DbInstance } from "../db/database.js";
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

export class EventsService {
  constructor(private db: DbInstance) {}

  listUpcoming(includePast = false): EventRecord[] {
    if (includePast) {
      return this.db
        .prepare("SELECT * FROM events ORDER BY starts_at ASC")
        .all() as EventRecord[];
    }
    const now = new Date().toISOString();
    return this.db
      .prepare("SELECT * FROM events WHERE starts_at > ? ORDER BY starts_at ASC")
      .all(now) as EventRecord[];
  }

  listPast(): EventRecord[] {
    const now = new Date().toISOString();
    return this.db
      .prepare("SELECT * FROM events WHERE starts_at < ? ORDER BY starts_at DESC")
      .all(now) as EventRecord[];
  }

  search(filters: SearchEventsFilters): EventRecord[] {
    const clauses: string[] = [];
    const params: unknown[] = [];

    if (filters.from) {
      clauses.push("starts_at >= ?");
      params.push(new Date(filters.from).toISOString());
    } else {
      clauses.push("starts_at > ?");
      params.push(new Date().toISOString());
    }

    if (filters.to) {
      const end = filters.to.includes("T") ? filters.to : `${filters.to}T23:59:59.999Z`;
      clauses.push("starts_at <= ?");
      params.push(new Date(end).toISOString());
    }

    if (filters.q?.trim()) {
      const term = `%${filters.q.trim()}%`;
      clauses.push("(name LIKE ? OR venue LIKE ? OR city LIKE ? OR event_code LIKE ?)");
      params.push(term, term, term, term);
    }

    if (filters.category) {
      clauses.push("category = ?");
      params.push(filters.category);
    }

    if (filters.city) {
      clauses.push("city = ?");
      params.push(filters.city);
    }

    if (filters.minPrice !== undefined && !Number.isNaN(filters.minPrice)) {
      clauses.push("ticket_price >= ?");
      params.push(filters.minPrice);
    }

    if (filters.maxPrice !== undefined && !Number.isNaN(filters.maxPrice)) {
      clauses.push("ticket_price <= ?");
      params.push(filters.maxPrice);
    }

    const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";
    return this.db
      .prepare(`SELECT * FROM events ${where} ORDER BY starts_at ASC`)
      .all(...params) as EventRecord[];
  }

  getById(id: string): EventRecord {
    const row = this.db.prepare("SELECT * FROM events WHERE id = ?").get(id) as
      | EventRecord
      | undefined;
    if (!row) throw new AppError("Event not found", 404);
    return row;
  }

  create(input: CreateEventInput): EventRecord {
    const code = input.event_code.trim().toUpperCase();
    const dup = this.db
      .prepare("SELECT id FROM events WHERE event_code = ?")
      .get(code) as { id: string } | undefined;
    if (dup) {
      throw new AppError("An event with this code already exists", 409);
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const startsAt = new Date(input.starts_at).toISOString();

    this.db
      .prepare(
        `INSERT INTO events (
          id, event_code, name, venue, city, category, starts_at,
          ticket_price, seats_available, description, image_url, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        id,
        code,
        input.name.trim(),
        input.venue.trim(),
        (input.city ?? "").trim(),
        input.category,
        startsAt,
        input.ticket_price,
        input.seats_available,
        (input.description ?? "").trim(),
        input.image_url ?? null,
        now,
        now,
      );

    return this.getById(id);
  }

  update(id: string, patch: Partial<CreateEventInput>): EventRecord {
    const existing = this.getById(id);

    if (patch.event_code !== undefined) {
      const code = patch.event_code.trim().toUpperCase();
      const dup = this.db
        .prepare("SELECT id FROM events WHERE event_code = ? AND id != ?")
        .get(code, id) as { id: string } | undefined;
      if (dup) {
        throw new AppError("An event with this code already exists", 409);
      }
    }

    const next = {
      event_code: patch.event_code ? patch.event_code.trim().toUpperCase() : existing.event_code,
      name: patch.name !== undefined ? patch.name.trim() : existing.name,
      venue: patch.venue !== undefined ? patch.venue.trim() : existing.venue,
      city: patch.city !== undefined ? patch.city.trim() : existing.city,
      category: patch.category ?? existing.category,
      starts_at: patch.starts_at ? new Date(patch.starts_at).toISOString() : existing.starts_at,
      ticket_price: patch.ticket_price ?? existing.ticket_price,
      seats_available: patch.seats_available ?? existing.seats_available,
      description:
        patch.description !== undefined ? patch.description.trim() : existing.description,
      image_url: patch.image_url !== undefined ? patch.image_url : existing.image_url,
      updated_at: new Date().toISOString(),
    };

    this.db
      .prepare(
        `UPDATE events SET
          event_code = ?, name = ?, venue = ?, city = ?, category = ?,
          starts_at = ?, ticket_price = ?, seats_available = ?,
          description = ?, image_url = ?, updated_at = ?
         WHERE id = ?`,
      )
      .run(
        next.event_code,
        next.name,
        next.venue,
        next.city,
        next.category,
        next.starts_at,
        next.ticket_price,
        next.seats_available,
        next.description,
        next.image_url,
        next.updated_at,
        id,
      );

    return this.getById(id);
  }

  delete(id: string): void {
    const info = this.db.prepare("DELETE FROM events WHERE id = ?").run(id);
    if (info.changes === 0) {
      throw new AppError("Event not found", 404);
    }
  }

  addSeats(id: string, seats: number): EventRecord {
    if (!Number.isInteger(seats) || seats < 1) {
      throw new AppError("Seats must be a whole number of at least 1", 400);
    }
    const now = new Date().toISOString();
    const info = this.db
      .prepare("UPDATE events SET seats_available = seats_available + ?, updated_at = ? WHERE id = ?")
      .run(seats, now, id);
    if (info.changes === 0) {
      throw new AppError("Event not found", 404);
    }
    return this.getById(id);
  }
}

