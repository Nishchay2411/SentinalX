import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { query } from "../lib/db";
import { requireAuth, signToken, AUTH_COOKIE_NAME, authCookieOptions } from "../middleware/auth";

const router = Router();

interface UserRow {
  id: number;
  name: string | null;
  email: string;
  password_hash: string;
}

const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(100),
  email: z.string().trim().email("Enter a valid email address").max(150),
  password: z.string().min(8, "Password must be at least 8 characters").max(72),
});

const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

/** POST /api/auth/register */
router.post("/register", async (req, res) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      const message = parsed.error.errors[0]?.message ?? "Invalid input.";
      return res.status(400).json({ error: message });
    }

    const { name, password } = parsed.data;
    const email = parsed.data.email.toLowerCase();

    const existing = await query<{ id: number }[]>(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [email]
    );
    if (existing.length > 0) {
      return res.status(409).json({ error: "An account with that email already exists." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const result = await query<{ insertId: number }>(
      "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
      [name, email, passwordHash]
    );

    const token = signToken(result.insertId);
    res.cookie(AUTH_COOKIE_NAME, token, authCookieOptions);

    return res.status(201).json({ id: result.insertId, name, email });
  } catch (err) {
    console.error("[POST /api/auth/register]", err);
    return res.status(500).json({ error: "Something went wrong while creating your account." });
  }
});

/** POST /api/auth/login */
router.post("/login", async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      const message = parsed.error.errors[0]?.message ?? "Invalid input.";
      return res.status(400).json({ error: message });
    }

    const email = parsed.data.email.toLowerCase().trim();
    const rows = await query<UserRow[]>(
      "SELECT id, name, email, password_hash FROM users WHERE email = ? LIMIT 1",
      [email]
    );
    const user = rows[0];
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const isValid = await bcrypt.compare(parsed.data.password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    const token = signToken(user.id);
    res.cookie(AUTH_COOKIE_NAME, token, authCookieOptions);

    return res.json({
      id: user.id,
      name: user.name ?? user.email.split("@")[0],
      email: user.email,
    });
  } catch (err) {
    console.error("[POST /api/auth/login]", err);
    return res.status(500).json({ error: "Something went wrong while signing you in." });
  }
});

/** POST /api/auth/logout */
router.post("/logout", (_req, res) => {
  res.clearCookie(AUTH_COOKIE_NAME, { ...authCookieOptions, maxAge: undefined });
  return res.json({ ok: true });
});

/** GET /api/auth/me — used by the client on load to check if a session cookie is still valid. */
router.get("/me", requireAuth, async (req, res) => {
  const rows = await query<UserRow[]>("SELECT id, name, email FROM users WHERE id = ? LIMIT 1", [
    req.userId,
  ]);
  const user = rows[0];
  if (!user) return res.status(401).json({ error: "Unauthorized" });
  return res.json({ id: user.id, name: user.name ?? user.email.split("@")[0], email: user.email });
});

export default router;
