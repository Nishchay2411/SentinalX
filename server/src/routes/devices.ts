import { Router } from "express";
import { z } from "zod";
import { query } from "../lib/db";
import { requireAuth } from "../middleware/auth";
import { userOwnsDevice, findDeviceByToken, generateDeviceToken } from "../lib/device-auth";
import { emitToDevice } from "../lib/socket-emit";
import type { Device, LocationPoint } from "../lib/types";

const router = Router();

const registerDeviceSchema = z.object({
  device_name: z.string().trim().min(1).max(100).default("New device"),
  fcm_token: z.string().trim().max(255).optional().nullable(),
});

/**
 * POST /api/devices/register
 * Registers a new device under the signed-in user's account and returns
 * a unique device_token. That token is what the companion mobile app
 * authenticates with when it later calls /api/locations, /api/commands
 * pending, etc — it never sees the user's password or session cookie.
 */
router.post("/register", requireAuth, async (req, res) => {
  try {
    const parsed = registerDeviceSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      const message = parsed.error.errors[0]?.message ?? "Invalid input.";
      return res.status(400).json({ error: message });
    }

    const { device_name, fcm_token } = parsed.data;

    let deviceToken = generateDeviceToken();
    for (let attempt = 0; attempt < 5; attempt++) {
      const clash = await query<{ id: number }[]>(
        "SELECT id FROM devices WHERE device_token = ? LIMIT 1",
        [deviceToken]
      );
      if (clash.length === 0) break;
      deviceToken = generateDeviceToken();
    }

    const result = await query<{ insertId: number }>(
      `INSERT INTO devices (user_id, device_name, device_token, fcm_token, status)
       VALUES (?, ?, ?, ?, 'offline')`,
      [req.userId, device_name, deviceToken, fcm_token ?? null]
    );

    return res.status(201).json({
      id: result.insertId,
      device_name,
      device_token: deviceToken,
      status: "offline",
    });
  } catch (err) {
    console.error("[POST /api/devices/register]", err);
    return res.status(500).json({ error: "Failed to register device." });
  }
});

/**
 * GET /api/devices
 * Returns every device the signed-in user owns, plus its most recent
 * location (if any), in one round trip — what the dashboard sidebar
 * loads on mount.
 */
router.get("/", requireAuth, async (req, res) => {
  const devices = await query<Device[]>(
    `SELECT id, user_id, device_name, device_token, fcm_token, status, last_seen,
            battery_level, sim_status, sim_serial, network_type,
            home_latitude, home_longitude, failed_pin_attempts
     FROM devices
     WHERE user_id = ?
     ORDER BY id DESC`,
    [req.userId]
  );

  if (devices.length === 0) {
    return res.json({ devices: [] });
  }

  const deviceIds = devices.map((d) => d.id);
  const placeholders = deviceIds.map(() => "?").join(",");

  const latestLocations = await query<LocationPoint[]>(
    `SELECT l1.*
     FROM locations l1
     INNER JOIN (
       SELECT device_id, MAX(timestamp) AS max_ts
       FROM locations
       WHERE device_id IN (${placeholders})
       GROUP BY device_id
     ) l2 ON l1.device_id = l2.device_id AND l1.timestamp = l2.max_ts`,
    deviceIds
  );

  const locationByDevice = new Map(latestLocations.map((l) => [l.device_id, l]));
  const result = devices.map((d) => ({
    ...d,
    latest_location: locationByDevice.get(d.id) ?? null,
  }));

  return res.json({ devices: result });
});

const patchHomeSchema = z.object({
  home_latitude: z.number().min(-90).max(90),
  home_longitude: z.number().min(-180).max(180),
});

/**
 * PATCH /api/devices/:deviceId
 * Pins the device's current location as "home", so the dashboard's
 * distance-from-home stat has something to measure against.
 */
router.patch("/:deviceId", requireAuth, async (req, res) => {
  const deviceId = Number(req.params.deviceId);
  if (!Number.isInteger(deviceId)) {
    return res.status(400).json({ error: "Invalid device id." });
  }

  const owns = await userOwnsDevice(deviceId, req.userId!);
  if (!owns) {
    return res.status(404).json({ error: "Device not found." });
  }

  const parsed = patchHomeSchema.safeParse(req.body);
  if (!parsed.success) {
    const message = parsed.error.errors[0]?.message ?? "Invalid input.";
    return res.status(400).json({ error: message });
  }

  const { home_latitude, home_longitude } = parsed.data;
  await query("UPDATE devices SET home_latitude = ?, home_longitude = ? WHERE id = ?", [
    home_latitude,
    home_longitude,
    deviceId,
  ]);

  return res.json({ ok: true, home_latitude, home_longitude });
});

const eventSchema = z.object({
  device_token: z.string().min(1),
  event: z.enum(["wrong_pin", "sim_change", "unlock_success"]),
  sim_serial: z.string().max(64).optional(),
});

const WRONG_PIN_THRESHOLD = 3;

/**
 * POST /api/devices/:deviceId/events
 * Receives wrong-PIN / SIM-change / unlock-success reports from the
 * device app — what actually triggers the "3 failed PINs" and "SIM
 * changed" auto-alerts. Offline detection lives in the server-side
 * sweep instead (see lib/offline-sweep.ts).
 */
router.post("/:deviceId/events", async (req, res) => {
  const deviceId = Number(req.params.deviceId);
  if (!Number.isInteger(deviceId)) {
    return res.status(400).json({ error: "Invalid device id." });
  }

  const parsed = eventSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    const message = parsed.error.errors[0]?.message ?? "Invalid input.";
    return res.status(400).json({ error: message });
  }

  const { device_token, event, sim_serial } = parsed.data;
  const device = await findDeviceByToken(device_token);
  if (!device || device.id !== deviceId) {
    return res.status(401).json({ error: "Invalid device_token." });
  }

  if (event === "unlock_success") {
    await query("UPDATE devices SET failed_pin_attempts = 0 WHERE id = ?", [deviceId]);
    return res.json({ ok: true });
  }

  if (event === "wrong_pin") {
    const rows = await query<{ failed_pin_attempts: number }[]>(
      "SELECT failed_pin_attempts FROM devices WHERE id = ?",
      [deviceId]
    );
    const nextCount = (rows[0]?.failed_pin_attempts ?? 0) + 1;
    await query("UPDATE devices SET failed_pin_attempts = ? WHERE id = ?", [nextCount, deviceId]);

    if (nextCount >= WRONG_PIN_THRESHOLD) {
      const message = `${nextCount} failed unlock attempts detected`;
      await query(`INSERT INTO alerts (device_id, type, message) VALUES (?, 'security', ?)`, [
        deviceId,
        message,
      ]);
      emitToDevice(deviceId, "alert:new", { device_id: deviceId, type: "security", message });
      await query("UPDATE devices SET failed_pin_attempts = 0 WHERE id = ?", [deviceId]);
    }

    return res.json({ ok: true, failed_pin_attempts: nextCount });
  }

  // event === "sim_change"
  const rows = await query<{ sim_serial: string | null }[]>(
    "SELECT sim_serial FROM devices WHERE id = ?",
    [deviceId]
  );
  const previousSerial = rows[0]?.sim_serial ?? null;
  const changed = previousSerial !== null && sim_serial !== undefined && sim_serial !== previousSerial;

  await query("UPDATE devices SET sim_serial = ?, sim_status = ? WHERE id = ?", [
    sim_serial ?? null,
    changed ? "changed" : "active",
    deviceId,
  ]);

  if (changed) {
    const message = "SIM card change detected";
    await query(`INSERT INTO alerts (device_id, type, message) VALUES (?, 'sim_change', ?)`, [
      deviceId,
      message,
    ]);
    emitToDevice(deviceId, "alert:new", { device_id: deviceId, type: "sim_change", message });
  }

  return res.json({ ok: true, changed });
});

export default router;
