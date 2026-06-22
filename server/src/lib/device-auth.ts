import { query } from "./db";

/**
 * Confirms the given device belongs to the given user. Used by every
 * dashboard-facing route (locations history, commands, alerts) so a
 * signed-in user can never read or control another account's device by
 * guessing an id.
 */
export async function userOwnsDevice(deviceId: number, userId: string | number): Promise<boolean> {
  const rows = await query<{ id: number }[]>(
    "SELECT id FROM devices WHERE id = ? AND user_id = ? LIMIT 1",
    [deviceId, userId]
  );
  return rows.length > 0;
}

/**
 * Looks a device up by the secret token the device itself presents
 * (mobile app -> server calls, no user session involved).
 */
export async function findDeviceByToken(deviceToken: string) {
  const rows = await query<{ id: number; user_id: number }[]>(
    "SELECT id, user_id FROM devices WHERE device_token = ? LIMIT 1",
    [deviceToken]
  );
  return rows[0] ?? null;
}

export function generateDeviceToken(): string {
  const bytes = new Uint8Array(32);
  for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}
