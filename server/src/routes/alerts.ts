import { Router } from "express";
import { query } from "../lib/db";
import { userOwnsDevice } from "../lib/device-auth";
import { requireAuth } from "../middleware/auth";
import type { Alert } from "../lib/types";

const router = Router();

/**
 * GET /api/alerts/:deviceId?limit=20
 * Used by both the sidebar's "Recent alerts" widget (limit=3) and any
 * future full alerts view.
 */
router.get("/:deviceId", requireAuth, async (req, res) => {
  const deviceId = Number(req.params.deviceId);
  if (!Number.isInteger(deviceId)) {
    return res.status(400).json({ error: "Invalid device id." });
  }

  const owns = await userOwnsDevice(deviceId, req.userId!);
  if (!owns) {
    return res.status(404).json({ error: "Device not found." });
  }

  const rawLimit = Number(req.query.limit);
  const limit = Math.max(1, Math.min(Number.isFinite(rawLimit) ? Math.floor(rawLimit) : 0, 100) || 20);

  const alerts = await query<Alert[]>(
    `SELECT id, device_id, type, message, created_at
     FROM alerts
     WHERE device_id = ?
     ORDER BY created_at DESC
     LIMIT ${limit}`,
    [deviceId]
  );

  return res.json({ alerts });
});

export default router;
