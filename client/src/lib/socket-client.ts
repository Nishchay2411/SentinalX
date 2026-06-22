import { io, type Socket } from "socket.io-client";
import { API_URL } from "@/lib/api";

let socket: Socket | null = null;

/**
 * Returns a singleton Socket.io client connection, creating it on first
 * call. Reused across the whole dashboard so we don't open a fresh
 * WebSocket per component. Unlike the Next.js version (same-origin,
 * relative connection), this connects to the Express server's own
 * origin explicitly since client and server run on different ports.
 */
export function getSocket(): Socket {
  if (!socket) {
    socket = io(API_URL, {
      path: "/socket.io",
      transports: ["websocket", "polling"],
      autoConnect: true,
      withCredentials: true,
    });
  }
  return socket;
}
