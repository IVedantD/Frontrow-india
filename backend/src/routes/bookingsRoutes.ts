import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import type { BookingsService } from "../services/bookingsService.js";

export function createBookingsRouter(bookingsService: BookingsService): Router {
  const router = Router();

  router.get("/me", requireAuth, (req, res) => {
    res.json(bookingsService.getMyBookings(req.user!.sub));
  });

  router.post("/:id/cancel", requireAuth, (req, res) => {
    const cancelled = bookingsService.cancelBooking(req.user!.sub, String(req.params.id));
    res.json(cancelled);
  });

  return router;
}

