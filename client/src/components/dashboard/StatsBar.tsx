import { useState } from "react";
import { Home, Navigation } from "lucide-react";
import { haversineDistanceMeters, formatDistance } from "@/lib/geo";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api";
import type { DeviceWithLocation } from "@/types";

export function StatsBar({ device }: { device: DeviceWithLocation }) {
  const { toast } = useToast();
  const [isSettingHome, setIsSettingHome] = useState(false);

  const location = device.latest_location;
  const hasHome = device.home_latitude !== null && device.home_longitude !== null;

  const distance =
    hasHome && location
      ? haversineDistanceMeters(
          device.home_latitude as number,
          device.home_longitude as number,
          location.latitude,
          location.longitude
        )
      : null;

  async function setCurrentAsHome() {
    if (!location) return;
    setIsSettingHome(true);
    try {
      const res = await apiFetch(`/api/devices/${device.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          home_latitude: location.latitude,
          home_longitude: location.longitude,
        }),
      });
      if (!res.ok) throw new Error();
      toast({ title: "Home location set", description: "Distance will now be measured from here." });
    } catch {
      toast({ title: "Couldn't set home location", variant: "destructive" });
    } finally {
      setIsSettingHome(false);
    }
  }

  return (
    <div className="pointer-events-none absolute inset-x-3 bottom-3 z-[1000] flex flex-wrap items-center justify-between gap-2 rounded-lg border border-gray-800 bg-gray-950/85 px-4 py-2.5 text-xs text-gray-300 shadow-lg backdrop-blur-sm">
      <div className="flex items-center gap-4">
        <span className="flex items-center gap-1.5">
          <Home className="h-3.5 w-3.5 text-gray-500" />
          {distance !== null ? (
            <>
              <span className="text-gray-500">From home:</span>
              <span className="font-medium text-gray-100">{formatDistance(distance)}</span>
            </>
          ) : (
            <span className="pointer-events-auto">
              <Button
                size="sm"
                variant="link"
                className="h-auto p-0 text-xs text-sentinel-indigo"
                onClick={setCurrentAsHome}
                disabled={isSettingHome || !location}
              >
                {isSettingHome ? "Setting…" : "Set current location as home"}
              </Button>
            </span>
          )}
        </span>
        <span className="hidden items-center gap-1.5 sm:flex">
          <Navigation className="h-3.5 w-3.5 text-gray-500" />
          <span className="text-gray-500">Lat:</span>
          <span className="font-mono text-gray-100">
            {location ? location.latitude.toFixed(5) : "—"}
          </span>
          <span className="text-gray-500">Lng:</span>
          <span className="font-mono text-gray-100">
            {location ? location.longitude.toFixed(5) : "—"}
          </span>
        </span>
      </div>
    </div>
  );
}
