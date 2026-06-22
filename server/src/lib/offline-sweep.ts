import { query } from "./db";
import { emitToDevice } from "./socket-emit";

const THRESHOLD_SECONDS = Number(process.env.DEVICE_OFFLINE_THRESHOLD_SECONDS || 120);

/**
 * Finds every device that's currently marked 'online' but hasn't sent a
 * location ping in THRESHOLD_SECONDS, flips it to 'offline', and writes
 * an alert row for each one. Called on an interval from src/index.ts,
 * and also exposed as a one-shot HTTP endpoint (GET /api/cron/check-offline)
 * for deployments that prefer an external scheduler over the in-process
 * interval.
 */
export async function sweepOfflineDevices() {
  const stale = await query<{ id: number; device_name: string | null }[]>(
    `SELECT id, device_name FROM devices
     WHERE status = 'online'
       AND (last_seen IS NULL OR last_seen < (NOW() - INTERVAL ${THRESHOLD_SECONDS} SECOND))`
  );

  if (stale.length === 0) {
    return { markedOffline: 0 };
  }

  const ids = stale.map((d) => d.id);
  const placeholders = ids.map(() => "?").join(",");

  await query(`UPDATE devices SET status = 'offline' WHERE id IN (${placeholders})`, ids);

  for (const device of stale) {
    const message = `${device.device_name || "Device"} went offline`;
    await query(
      `INSERT INTO alerts (device_id, type, message) VALUES (?, 'offline', ?)`,
      [device.id, message]
    );
    emitToDevice(device.id, "device:offline", { device_id: device.id, message });
    emitToDevice(device.id, "alert:new", { device_id: device.id, type: "offline", message });
  }

  return { markedOffline: stale.length };
}
