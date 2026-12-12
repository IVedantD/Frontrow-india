import { Router } from "express";
import { z } from "zod";
import { AppError } from "../errors/AppError.js";
import { optionalAuth, requireAdmin, requireAuth } from "../middleware/auth.js";
import type { BookingsService } from "../services/bookingsService.js";
import type { EventsService } from "../services/eventsService.js";

const CATEGORIES = ["concert", "conference", "sports", "theatre", "comedy", "festival"] as const;

const createEventSchema = z.object({
  event_code: z.string().trim().min(2, "Event code is required").max(40),
  name: z.string().trim().min(2, "Name is required").max(120),
  venue: z.string().trim().min(2, "Venue is required").max(120),
  city: z.string().trim().max(60).optional().default(""),
  category: z.enum(CATEGORIES),
  starts_at: z.string().min(1, "Date and time are required"),
  ticket_price: z.coerce.number().min(0, "Price cannot be negative"),
  seats_available: z.coerce.number().int("Seats must be a whole number").min(0),
  description: z.string().trim().max(1000).optional().default(""),
  image_url: z.string().trim().url("Image must be a URL").nullable().optional().or(z.literal("")),
});

const updateEventSchema = createEventSchema.partial();

const bookSchema = z.object({
  tickets: z.number().int("Tickets must be a whole number").min(1, "At least 1 ticket is required"),
});

const addSeatsSchema = z.object({
  seats: z.number().int("Seats must be a whole number").min(1, "At least 1 seat is required"),
});

export function createEventsRouter(
  eventsService: EventsService,
  bookingsService: BookingsService,
): Router {
  const router = Router();

  router.get("/", optionalAuth, (req, res) => {
    const includePast = req.query.includePast === "true" && req.user?.role === "admin";
    res.json(eventsService.listUpcoming(includePast));
  });

  router.get("/past", (_req, res) => {
    res.json(eventsService.listPast());
  });

  router.get("/search", (req, res) => {
    const minPrice =
      req.query.minPrice !== undefined ? Number(req.query.minPrice) : undefined;
    const maxPrice =
      req.query.maxPrice !== undefined ? Number(req.query.maxPrice) : undefined;
    const results = eventsService.search({
      q: typeof req.query.q === "string" ? req.query.q : undefined,
      category: typeof req.query.category === "string" ? req.query.category : undefined,
      city: typeof req.query.city === "string" ? req.query.city : undefined,
      from: typeof req.query.from === "string" ? req.query.from : undefined,
      to: typeof req.query.to === "string" ? req.query.to : undefined,
      minPrice,
      maxPrice,
    });
    res.json(results);
  });

  router.get("/:id", (req, res) => {
    res.json(eventsService.getById(String(req.params.id)));
  });

  router.post("/", requireAuth, requireAdmin, (req, res) => {
    const parsed = createEventSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message ?? "Invalid event payload", 400);
    }
    const created = eventsService.create({
      ...parsed.data,
      image_url: parsed.data.image_url || null,
    });
    res.status(201).json(created);
  });

  router.put("/:id", requireAuth, requireAdmin, (req, res) => {
    const parsed = updateEventSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message ?? "Invalid event update", 400);
    }
    const updated = eventsService.update(String(req.params.id), {
      ...parsed.data,
      image_url: parsed.data.image_url === "" ? null : parsed.data.image_url,
    });
    res.json(updated);
  });

  router.delete("/:id", requireAuth, requireAdmin, (req, res) => {
    eventsService.delete(String(req.params.id));
    res.status(204).send();
  });

  router.post("/:id/book", requireAuth, (req, res) => {
    const parsed = bookSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message ?? "Invalid ticket count", 400);
    }
    const booking = bookingsService.bookEvent(
      req.user!.sub,
      String(req.params.id),
      parsed.data.tickets,
    );
    res.status(201).json(booking);
  });

  router.post("/:id/add-seats", requireAuth, requireAdmin, (req, res) => {
    const parsed = addSeatsSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message ?? "Invalid seat count", 400);
    }
    const updated = eventsService.addSeats(String(req.params.id), parsed.data.seats);
    res.json(updated);
  });

  router.get("/:id/bookings", requireAuth, requireAdmin, (req, res) => {
    res.json(bookingsService.getEventBookings(String(req.params.id)));
  });

  return router;
}

