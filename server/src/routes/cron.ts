import { Router } from "express";
import { sweepOfflineDevices } from "../lib/offline-sweep";

const router = Router();

/**
 * GET /api/cron/check-offline
 * The in-process interval in src/index.ts already does this
 * automatically, so you don't need to wire this up for local dev. It's
 * here for deployments where an external scheduler is preferred over a
 * long-running setInterval — just hit this URL on whatever cadence you
 * like.
 */
router.get("/check-offline", async (_req, res) => {
  const result = await sweepOfflineDevices();
  return res.json(result);
});

export default router;
