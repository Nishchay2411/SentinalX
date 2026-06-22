// Augments Express's Request type so `req.userId` is recognized
// throughout the app after the requireAuth middleware runs.
import "express";

declare global {
  namespace Express {
    interface Request {
      userId?: number;
    }
  }
}

export {};
