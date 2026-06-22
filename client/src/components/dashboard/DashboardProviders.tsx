import { useEffect, useRef } from "react";
import { useAuth } from "@/context/AuthContext";
import { getSocket } from "@/lib/socket-client";
import { apiFetch } from "@/lib/api";
import { useDeviceStore } from "@/store/useDeviceStore";
import { useToast } from "@/hooks/use-toast";
import type { DeviceWithLocation, Alert } from "@/types";

/**
 * Mounted once in the dashboard layout. Responsible for:
 *  1. Fetching the signed-in user's devices on load.
 *  2. Opening the Socket.io connection and keeping the room subscription
 *     in sync with whichever device is currently selected.
 *  3. Translating realtime events (location pushes, status flips, new
 *     alerts, command confirmations) into store updates + toasts.
 *
 * Renders nothing — it's pure wiring, mounted alongside the visible
 * layout rather than wrapping it, so it can't accidentally affect
 * layout/styling.
 */
export function DashboardProviders() {
  const { status } = useAuth();
  const { toast } = useToast();

  const devices = useDeviceStore((s) => s.devices);
  const selectedDeviceId = useDeviceStore((s) => s.selectedDeviceId);
  const setDevices = useDeviceStore((s) => s.setDevices);
  const setLoadingDevices = useDeviceStore((s) => s.setLoadingDevices);
  const applyLocationUpdate = useDeviceStore((s) => s.applyLocationUpdate);
  const setDeviceStatus = useDeviceStore((s) => s.setDeviceStatus);
  const prependAlert = useDeviceStore((s) => s.prependAlert);

  const subscribedRoom = useRef<number | null>(null);

  // 1. Initial device fetch.
  useEffect(() => {
    if (status !== "authenticated") return;
    let cancelled = false;

    (async () => {
      setLoadingDevices(true);
      try {
        const res = await apiFetch("/api/devices");
        const data = await res.json();
        if (!cancelled && res.ok) {
          setDevices(data.devices as DeviceWithLocation[]);
        }
      } catch (err) {
        console.error("Failed to load devices:", err);
      } finally {
        if (!cancelled) setLoadingDevices(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // 2 & 3. Socket connection + event wiring.
  useEffect(() => {
    if (status !== "authenticated") return;
    const socket = getSocket();

    function onLocationUpdate(payload: {
      device_id: number;
      latitude: number;
      longitude: number;
      timestamp: string;
      battery_level?: number;
      network_type?: string;
      status?: "online" | "offline";
    }) {
      applyLocationUpdate(
        payload.device_id,
        { latitude: payload.latitude, longitude: payload.longitude, timestamp: payload.timestamp },
        {
          battery_level: payload.battery_level,
          network_type: payload.network_type,
          status: payload.status ?? "online",
        }
      );
    }

    function onDeviceOnline(payload: { device_id: number }) {
      setDeviceStatus(payload.device_id, "online");
    }

    function onDeviceOffline(payload: { device_id: number; message?: string }) {
      setDeviceStatus(payload.device_id, "offline");
    }

    function onAlertNew(payload: Alert & { device_id: number }) {
      prependAlert(payload as Alert);
      const variant =
        payload.type === "sim_change" || payload.type === "security" ? "destructive" : undefined;
      toast({
        title: "New alert",
        description: payload.message,
        variant: variant as never,
      });
    }

    function onCommandExecuted() {
      toast({ title: "Command completed", description: "The device confirmed it ran." });
    }

    socket.on("location:update", onLocationUpdate);
    socket.on("device:online", onDeviceOnline);
    socket.on("device:offline", onDeviceOffline);
    socket.on("alert:new", onAlertNew);
    socket.on("command:executed", onCommandExecuted);

    return () => {
      socket.off("location:update", onLocationUpdate);
      socket.off("device:online", onDeviceOnline);
      socket.off("device:offline", onDeviceOffline);
      socket.off("alert:new", onAlertNew);
      socket.off("command:executed", onCommandExecuted);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // Keep the device "room" subscription in sync with the selected device,
  // so realtime pushes are targeted instead of broadcast to every device.
  useEffect(() => {
    if (status !== "authenticated" || !selectedDeviceId) return;
    const socket = getSocket();

    if (subscribedRoom.current !== null && subscribedRoom.current !== selectedDeviceId) {
      socket.emit("device:unsubscribe", subscribedRoom.current);
    }
    socket.emit("device:subscribe", selectedDeviceId);
    subscribedRoom.current = selectedDeviceId;

    return () => {
      if (subscribedRoom.current !== null) {
        socket.emit("device:unsubscribe", subscribedRoom.current);
      }
    };
  }, [status, selectedDeviceId]);

  // Subscribe to every owned device's room too, so the sidebar's status
  // badges and alert feed stay live even for devices that aren't the
  // currently-selected one.
  useEffect(() => {
    if (status !== "authenticated" || devices.length === 0) return;
    const socket = getSocket();
    devices.forEach((d) => socket.emit("device:subscribe", d.id));
    return () => {
      devices.forEach((d) => socket.emit("device:unsubscribe", d.id));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, devices.map((d) => d.id).join(",")]);

  return null;
}
