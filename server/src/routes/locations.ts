import { Router } from "express";
import { z } from "zod";
import { query } from "../lib/db";
import { findDeviceByToken, userOwnsDevice } from "../lib/device-auth";
import { emitToDevice } from "../lib/socket-emit";
import { requireAuth } from "../middleware/auth";
import type { LocationPoint } from "../lib/types";

const router = Router();

const locationSchema = z.object({
  device_id: z.number().int().positive().optional(),
  device_token: z.string().min(1, "device_token is required"),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  battery_level: z.number().int().min(0).max(100).optional(),
  network_type: z.string().max(20).optional(),
  sim_serial: z.string().max(64).optional(),
});

/**
 * POST /api/locations
 * Called by the device/companion app on every location ping. device_id
 * is optional — device_token alone identifies and authenticates the
 * device.
 *
 * Side effects: inserts into `locations`, marks the device 'online' and
 * bumps last_seen, optionally updates battery/network/SIM telemetry,
 * detects a SIM change, and pushes a live update over Socket.io.
 */
router.post("/", async (req, res) => {
  try {
    const parsed = locationSchema.safeParse(req.body);
    if (!parsed.success) {
      const message = parsed.error.errors[0]?.message ?? "Invalid input.";
      return res.status(400).json({ error: message });
    }

    const { device_token, lat, lng, battery_level, network_type, sim_serial } = parsed.data;

    const device = await findDeviceByToken(device_token);
    if (!device) {
      return res.status(401).json({ error: "Unknown device_token." });
    }

    const result = await query<{ insertId: number }>(
      `INSERT INTO locations (device_id, latitude, longitude) VALUES (?, ?, ?)`,
      [device.id, lat, lng]
    );

    await query(
      `UPDATE devices
       SET status = 'online',
           last_seen = CURRENT_TIMESTAMP,
           battery_level = COALESCE(?, battery_level),
           network_type = COALESCE(?, network_type)
       WHERE id = ?`,
      [battery_level ?? null, network_type ?? null, device.id]
    );

    if (sim_serial) {
      const rows = await query<{ sim_serial: string | null }[]>(
        "SELECT sim_serial FROM devices WHERE id = ?",
        [device.id]
      );
      const previousSim = rows[0]?.sim_serial ?? null;

      if (previousSim && previousSim !== sim_serial) {
        await query("UPDATE devices SET sim_serial = ?, sim_status = 'changed' WHERE id = ?", [
          sim_serial,
          device.id,
        ]);
        await query(
          `INSERT INTO alerts (device_id, type, message) VALUES (?, 'sim_change', 'SIM card was changed')`,
          [device.id]
        );
        emitToDevice(device.id, "alert:new", {
          device_id: device.id,
          type: "sim_change",
          message: "SIM card was changed",
        });
      } else if (!previousSim) {
        await query("UPDATE devices SET sim_serial = ? WHERE id = ?", [sim_serial, device.id]);
      }
    }

    const point = {
      id: result.insertId,
      device_id: device.id,
      latitude: lat,
      longitude: lng,
      timestamp: new Date().toISOString(),
    };

    emitToDevice(device.id, "location:update", point);
    emitToDevice(device.id, "device:online", { device_id: device.id });

    return res.status(201).json(point);
  } catch (err) {
    console.error("[POST /api/locations]", err);
    return res.status(500).json({ error: "Failed to record location." });
  }
});

/**
 * GET /api/locations/:deviceId
 * - default: { latest } most recent point
 * - ?history=true&limit=N: { history } newest-first list, for the
 *   history table + path replay.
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

  const wantsHistory = req.query.history === "true";

  if (wantsHistory) {
    const rawLimit = Number(req.query.limit);
    const limit = Math.max(1, Math.min(Number.isFinite(rawLimit) ? Math.floor(rawLimit) : 0, 500) || 100);

    const history = await query<LocationPoint[]>(
      `SELECT id, device_id, latitude, longitude, timestamp
       FROM locations
       WHERE device_id = ?
       ORDER BY timestamp DESC
       LIMIT ${limit}`,
      [deviceId]
    );

    return res.json({ history });
  }

  const rows = await query<LocationPoint[]>(
    `SELECT id, device_id, latitude, longitude, timestamp
     FROM locations
     WHERE device_id = ?
     ORDER BY timestamp DESC
     LIMIT 1`,
    [deviceId]
  );

  return res.json({ latest: rows[0] ?? null });
});

export default router;
