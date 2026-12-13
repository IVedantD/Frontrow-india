import { Router } from "express";
import { z } from "zod";
import { AppError } from "../errors/AppError.js";
import { requireAuth } from "../middleware/auth.js";
import type { AuthService } from "../services/authService.js";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name is required").max(80),
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  phone: z
    .string()
    .trim()
    .max(20, "Phone number is too long")
    .refine((v) => v === "" || /^[+\d\s()-]{7,20}$/.test(v), "Enter a valid mobile number"),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(6, "New password must be at least 6 characters"),
});

export function createAuthRouter(authService: AuthService): Router {
  const router = Router();

  router.post("/register", async (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message ?? "Invalid registration details", 400);
    }
    const result = await authService.register(
      parsed.data.name,
      parsed.data.email,
      parsed.data.password,
    );
    res.status(201).json(result);
  });

  router.post("/login", async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message ?? "Invalid login details", 400);
    }
    const result = await authService.login(parsed.data.email, parsed.data.password);
    res.status(200).json(result);
  });

  router.get("/profile", requireAuth, async (req, res) => {
    res.json(await authService.getProfile(req.user!.sub));
  });

  router.put("/profile", requireAuth, async (req, res) => {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message ?? "Invalid profile details", 400);
    }
    res.json(await authService.updateProfile(req.user!.sub, parsed.data.name, parsed.data.phone));
  });

  router.post("/change-password", requireAuth, async (req, res) => {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new AppError(parsed.error.issues[0]?.message ?? "Invalid password details", 400);
    }
    res.json(
      await authService.changePassword(
        req.user!.sub,
        parsed.data.currentPassword,
        parsed.data.newPassword,
      ),
    );
  });

  return router;
}
