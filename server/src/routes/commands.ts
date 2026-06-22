import { Router } from "express";
import { z } from "zod";
import { query } from "../lib/db";
import { userOwnsDevice, findDeviceByToken } from "../lib/device-auth";
import { emitToDevice } from "../lib/socket-emit";
import { requireAuth } from "../middleware/auth";
import type { Command } from "../lib/types";

const router = Router();

const commandSchema = z.object({
  device_id: z.number().int().positive(),
  type: z.enum(["alarm", "lock", "wipe", "camera", "mic"]),
});

/**
 * POST /api/commands
 * Dashboard "Quick actions" call this. Inserts a pending command and
 * immediately pushes it over Socket.io to the target device (which is
 * also free to just poll GET /api/commands/pending/:deviceId, e.g. if
 * it was offline when the push went out).
 */
router.post("/", requireAuth, async (req, res) => {
  try {
    const parsed = commandSchema.safeParse(req.body);
    if (!parsed.success) {
      const message = parsed.error.errors[0]?.message ?? "Invalid input.";
      return res.status(400).json({ error: message });
    }

    const { device_id, type } = parsed.data;

    const owns = await userOwnsDevice(device_id, req.userId!);
    if (!owns) {
      return res.status(404).json({ error: "Device not found." });
    }

    const result = await query<{ insertId: number }>(
      `INSERT INTO commands (device_id, type, status) VALUES (?, ?, 'pending')`,
      [device_id, type]
    );

    const command: Command = {
      id: result.insertId,
      device_id,
      type,
      status: "pending",
      created_at: new Date().toISOString(),
    };

    emitToDevice(device_id, "command:new", command);

    return res.status(201).json(command);
  } catch (err) {
    console.error("[POST /api/commands]", err);
    return res.status(500).json({ error: "Failed to send command." });
  }
});

/**
 * GET /api/commands/pending/:deviceId?device_token=...
 * Polled by the device/companion app. Authenticated with the device's
 * own token (query param or x-device-token header), not a user session.
 */
router.get("/pending/:deviceId", async (req, res) => {
  const deviceId = Number(req.params.deviceId);
  if (!Number.isInteger(deviceId)) {
    return res.status(400).json({ error: "Invalid device id." });
  }

  const deviceToken =
    (req.headers["x-device-token"] as string | undefined) || (req.query.device_token as string | undefined);

  if (!deviceToken) {
    return res.status(401).json({ error: "device_token is required." });
  }

  const device = await findDeviceByToken(deviceToken);
  if (!device || device.id !== deviceId) {
    return res.status(401).json({ error: "Invalid device_token." });
  }

  const pending = await query<Command[]>(
    `SELECT id, device_id, type, status, created_at
     FROM commands
     WHERE device_id = ? AND status = 'pending'
     ORDER BY created_at ASC`,
    [deviceId]
  );

  return res.json({ commands: pending });
});

const patchSchema = z.object({
  device_token: z.string().min(1, "device_token is required"),
  status: z.enum(["executed"]).default("executed"),
});

/**
 * PATCH /api/commands/:id
 * The device app calls this once it's actually carried out a command,
 * authenticating with its own device_token. Pushes "command:executed"
 * back to the dashboard.
 */
router.patch("/:id", async (req, res) => {
  const commandId = Number(req.params.id);
  if (!Number.isInteger(commandId)) {
    return res.status(400).json({ error: "Invalid command id." });
  }

  const parsed = patchSchema.safeParse(req.body ?? {});
  if (!parsed.success) {
    const message = parsed.error.errors[0]?.message ?? "Invalid input.";
    return res.status(400).json({ error: message });
  }

  const { device_token } = parsed.data;
  const device = await findDeviceByToken(device_token);
  if (!device) {
    return res.status(401).json({ error: "Invalid device_token." });
  }

  const rows = await query<{ id: number; device_id: number }[]>(
    "SELECT id, device_id FROM commands WHERE id = ? LIMIT 1",
    [commandId]
  );
  const command = rows[0];
  if (!command || command.device_id !== device.id) {
    return res.status(404).json({ error: "Command not found." });
  }

  await query("UPDATE commands SET status = 'executed' WHERE id = ?", [commandId]);

  emitToDevice(device.id, "command:executed", {
    id: commandId,
    device_id: device.id,
    status: "executed",
  });

  return res.json({ id: commandId, status: "executed" });
});

export default router;
