import type { Server as IOServer } from "socket.io";

let io: IOServer | undefined;

export function setIO(server: IOServer) {
  io = server;
}

export function getIO(): IOServer | undefined {
  return io;
}

/** Room name convention: one room per device, joined by its dashboard viewers. */
export function deviceRoom(deviceId: number | string) {
  return `device:${deviceId}`;
}

/** Emits an event to everyone watching a given device's dashboard. No-ops safely if sockets aren't running yet. */
export function emitToDevice(deviceId: number | string, event: string, payload: unknown) {
  if (!io) return;
  io.to(deviceRoom(deviceId)).emit(event, payload);
}
