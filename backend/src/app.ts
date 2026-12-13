import cors from "cors";
import express, { type NextFunction, type Request, type Response } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import swaggerUi from "swagger-ui-express";
import { openApiSpec } from "./docs/openapi.js";
import { AppError } from "./errors/AppError.js";
import { createAuthRouter } from "./routes/authRoutes.js";
import { createBookingsRouter } from "./routes/bookingsRoutes.js";
import { createEventsRouter } from "./routes/eventsRoutes.js";
import { AuthService } from "./services/authService.js";
import { BookingsService } from "./services/bookingsService.js";
import { EventsService } from "./services/eventsService.js";

export function createApp() {
  const app = express();
  const isTest = process.env.VITEST === "true" || process.env.NODE_ENV === "test";

  app.use(
    helmet({
      contentSecurityPolicy: false,
    }),
  );
  const allowedOrigins = (process.env.CORS_ORIGIN || "http://localhost:5173")
    .split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin.replace(/\/+$/, ""))) {
          callback(null, true);
        } else {
          callback(new Error(`Origin ${origin} not allowed by CORS`));
        }
      },
      credentials: true,
    }),
  );
  app.use(express.json());

  if (!isTest) {
    app.use(
      "/api/auth",
      rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: 100,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: "Too many auth attempts, please try again later." },
      }),
    );
    app.use(
      "/api/events",
      rateLimit({
        windowMs: 60 * 1000,
        limit: 120,
        standardHeaders: true,
        legacyHeaders: false,
        message: { error: "Rate limit exceeded, please slow down." },
      }),
    );
  }

  const authService = new AuthService();
  const eventsService = new EventsService();
  const bookingsService = new BookingsService();

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true, service: "frontrow-backend", db: "mongodb" });
  });

  app.get("/api/docs.json", (_req, res) => {
    res.json(openApiSpec);
  });
  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));

  app.use("/api/auth", createAuthRouter(authService));
  app.use("/api/events", createEventsRouter(eventsService, bookingsService));
  app.use("/api/bookings", createBookingsRouter(bookingsService));

  app.use((_req, res) => {
    res.status(404).json({ error: "Not found" });
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      res.status(err.status).json({ error: err.message });
      return;
    }
    console.error(err);
    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}
