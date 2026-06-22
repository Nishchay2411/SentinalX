import { useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useDeviceStore } from "@/store/useDeviceStore";
import { LiveBadge } from "@/components/dashboard/LiveBadge";
import { StatsBar } from "@/components/dashboard/StatsBar";
import { apiFetch } from "@/lib/api";

const POLL_INTERVAL_MS = 15000;

// A custom divIcon instead of Leaflet's default marker image — gives us
// the pulsing "live" dot called for in the brief, and sidesteps the
// well-known bundler issue where Leaflet's default marker PNGs 404
// under most bundlers (Vite included).
function buildPulsingIcon(online: boolean) {
  const color = online ? "#22c55e" : "#ef4444";
  return L.divIcon({
    className: "",
    html: `
      <span style="position:relative;display:flex;height:18px;width:18px;">
        <span style="position:absolute;inline-size:100%;block-size:100%;border-radius:9999px;background:${color};opacity:0.75;${
      online ? "animation:pulse-ring 2.2s cubic-bezier(0.4,0,0.6,1) infinite;" : ""
    }"></span>
        <span style="position:relative;display:flex;height:18px;width:18px;border-radius:9999px;background:${color};border:2px solid #0b1220;box-shadow:0 0 0 2px rgba(0,0,0,0.3);"></span>
      </span>
    `,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

function RecenterOnUpdate({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  const hasCentered = useRef(false);

  useEffect(() => {
    if (!hasCentered.current) {
      map.setView([lat, lng], 15);
      hasCentered.current = true;
    } else {
      map.panTo([lat, lng], { animate: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lat, lng]);

  return null;
}

export function MapView() {
  const device = useDeviceStore((s) => s.selectedDevice());
  const applyLocationUpdate = useDeviceStore((s) => s.applyLocationUpdate);
  const setDeviceStatus = useDeviceStore((s) => s.setDeviceStatus);

  const deviceId = device?.id ?? null;

  // 15s polling fallback — keeps the map fresh even if the Socket.io
  // connection drops, per the "auto-refreshes every 15 seconds" spec.
  // Live pushes from DashboardProviders update the UI instantly in the
  // meantime; this is just the safety net.
  useEffect(() => {
    if (!deviceId) return;

    let cancelled = false;
    async function poll() {
      try {
        const res = await apiFetch(`/api/locations/${deviceId}`);
        const data = await res.json();
        if (cancelled || !res.ok || !data.latest) return;
        applyLocationUpdate(deviceId as number, data.latest);
      } catch (err) {
        console.error("Location poll failed:", err);
      }
    }

    poll();
    const interval = setInterval(poll, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [deviceId, applyLocationUpdate]);

  // Independently re-check online/offline status every 30s, in case the
  // server-side offline sweep flips it while this tab is idle.
  useEffect(() => {
    if (!deviceId) return;
    const interval = setInterval(async () => {
      try {
        const res = await apiFetch("/api/devices");
        const data = await res.json();
        const fresh = (data.devices ?? []).find((d: { id: number }) => d.id === deviceId);
        if (fresh) setDeviceStatus(deviceId, fresh.status);
      } catch {
        // best-effort; the next poll will retry
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [deviceId, setDeviceStatus]);

  if (!device) {
    return (
      <div className="flex h-full w-full items-center justify-center rounded-xl border border-gray-800 bg-gray-900/40 text-sm text-gray-500">
        Select a device to see its location.
      </div>
    );
  }

  const location = device.latest_location;
  const fallbackCenter: [number, number] = [20.5937, 78.9629]; // used only until a fix arrives
  const center: [number, number] = location ? [location.latitude, location.longitude] : fallbackCenter;
  const isOnline = device.status === "online";

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl border border-gray-800">
      <MapContainer
        center={center}
        zoom={location ? 15 : 4}
        scrollWheelZoom
        className="h-full w-full"
        attributionControl={true}
      >
        <TileLayer
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          subdomains={["a", "b", "c", "d"]}
          maxZoom={19}
        />

        {location && (
          <>
            <Marker position={[location.latitude, location.longitude]} icon={buildPulsingIcon(isOnline)}>
              <Popup>
                <span className="text-xs">
                  {device.device_name || "Device"}
                  <br />
                  {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}
                </span>
              </Popup>
            </Marker>
            <RecenterOnUpdate lat={location.latitude} lng={location.longitude} />
          </>
        )}
      </MapContainer>

      <LiveBadge live={isOnline} />
      <StatsBar device={device} />

      {!location && (
        <div className="pointer-events-none absolute inset-0 z-[999] flex items-center justify-center bg-gray-950/60">
          <p className="rounded-md border border-gray-800 bg-gray-950/90 px-4 py-2 text-sm text-gray-400">
            Waiting for the device&apos;s first location ping…
          </p>
        </div>
      )}
    </div>
  );
}
