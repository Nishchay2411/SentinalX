import "dotenv/config";
import { createServer } from "http";
import { Server as IOServer } from "socket.io";
import { createApp } from "./app";
import { setIO } from "./lib/socket-emit";
import { sweepOfflineDevices } from "./lib/offline-sweep";

const PORT = Number(process.env.PORT || 4000);
const SWEEP_INTERVAL_MS = Number(process.env.OFFLINE_SWEEP_INTERVAL_MS || 30000);

const app = createApp();
const httpServer = createServer(app);

const io = new IOServer(httpServer, {
  path: "/socket.io",
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  },
});

setIO(io);

io.on("connection", (socket) => {
  // The dashboard joins one room per device it cares about (see
  // DashboardProviders.tsx on the client) so updates only go to people
  // actually watching that device, not every connected socket.
  socket.on("device:subscribe", (deviceId: number | string) => {
    socket.join(`device:${deviceId}`);
  });

  socket.on("device:unsubscribe", (deviceId: number | string) => {
    socket.leave(`device:${deviceId}`);
  });
});

// Offline detection: sweep on an interval rather than relying solely on
// the on-demand /api/cron/check-offline endpoint, so devices flip to
// "offline" in near-real-time even with no external scheduler set up.
setInterval(() => {
  sweepOfflineDevices().catch((err) => console.error("[offline sweep]", err));
}, SWEEP_INTERVAL_MS);

httpServer.listen(PORT, () => {
  console.log(`SentinalX API listening on http://localhost:${PORT}`);
  console.log(`Socket.io path: /socket.io`);
  console.log(`Offline sweep every ${SWEEP_INTERVAL_MS / 1000}s`);
});
