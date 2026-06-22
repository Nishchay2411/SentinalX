import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";

import authRoutes from "./routes/auth";
import deviceRoutes from "./routes/devices";
import locationRoutes from "./routes/locations";
import commandRoutes from "./routes/commands";
import alertRoutes from "./routes/alerts";
import cronRoutes from "./routes/cron";

export function createApp() {
  const app = express();

  app.use(
    cors({
      origin: process.env.CLIENT_URL || "http://localhost:5173",
      credentials: true,
    })
  );
  app.use(express.json());
  app.use(cookieParser());

  app.get("/health", (_req, res) => res.json({ ok: true }));

  app.use("/api/auth", authRoutes);
  app.use("/api/devices", deviceRoutes);
  app.use("/api/locations", locationRoutes);
  app.use("/api/commands", commandRoutes);
  app.use("/api/alerts", alertRoutes);
  app.use("/api/cron", cronRoutes);

  // Centralized error handler — catches anything thrown/rejected inside
  // a route that wasn't already caught locally.
  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      _next: express.NextFunction
    ) => {
      console.error("[unhandled error]", err);
      res.status(500).json({ error: "Something went wrong." });
    }
  );

  return app;
}
