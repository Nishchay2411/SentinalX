import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET as string;

interface TokenPayload {
  userId: number;
}

/**
 * Reads the `sentinalx_token` httpOnly cookie, verifies it, and attaches
 * `req.userId`. Mirrors what NextAuth's session cookie did in the
 * Next.js version, just hand-rolled with jsonwebtoken since there's no
 * framework doing it for us here.
 */
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.sentinalx_token;

  if (!token) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  try {
    const payload = jwt.verify(token, JWT_SECRET) as TokenPayload;
    req.userId = payload.userId;
    next();
  } catch {
    return res.status(401).json({ error: "Unauthorized" });
  }
}

export function signToken(userId: number): string {
  const expiresIn = process.env.JWT_EXPIRES_IN || "30d";
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn } as jwt.SignOptions);
}

export const AUTH_COOKIE_NAME = "sentinalx_token";

export const authCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  maxAge: 30 * 24 * 60 * 60 * 1000, // 30 days
  path: "/",
};
