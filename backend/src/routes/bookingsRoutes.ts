import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import type { BookingsService } from "../services/bookingsService.js";

export function createBookingsRouter(bookingsService: BookingsService): Router {
  const router = Router();

  router.get("/me", requireAuth, async (req, res) => {
    res.json(await bookingsService.getMyBookings(req.user!.sub));
  });

  router.post("/:id/cancel", requireAuth, async (req, res) => {
    const cancelled = await bookingsService.cancelBooking(req.user!.sub, String(req.params.id));
    res.json(cancelled);
  });

  return router;
}
