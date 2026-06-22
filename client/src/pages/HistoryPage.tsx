import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useDeviceStore } from "@/store/useDeviceStore";
import { HistoryTable } from "@/components/dashboard/HistoryTable";
import { PathReplayMap } from "@/components/dashboard/PathReplayMap";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch } from "@/lib/api";
import type { LocationPoint } from "@/types";

export function HistoryPage() {
  const device = useDeviceStore((s) => s.selectedDevice());
  const [points, setPoints] = useState<LocationPoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!device) return;
    let cancelled = false;

    (async () => {
      setIsLoading(true);
      try {
        const res = await apiFetch(`/api/locations/${device.id}?history=true&limit=200`);
        const data = await res.json();
        if (!cancelled && res.ok) setPoints(data.history ?? []);
      } catch (err) {
        console.error("Failed to load history:", err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [device]);

  if (!device) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-sm text-gray-500">
        Select a device to see its location history.
      </div>
    );
  }

  // API returns newest-first (good for the table); the replay path wants
  // chronological order so the trail draws oldest -> newest.
  const chronological = [...points].reverse();

  return (
    <div className="flex h-full flex-col gap-4 p-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" asChild>
          <Link to="/dashboard">
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </Button>
        <div>
          <h1 className="text-sm font-semibold text-gray-100">
            Location history — {device.device_name || `Device #${device.id}`}
          </h1>
          <p className="text-xs text-gray-500">Last {points.length} recorded points</p>
        </div>
      </div>

      {isLoading ? (
        <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-2">
          <Skeleton className="h-full min-h-[320px] rounded-xl bg-gray-900" />
          <Skeleton className="h-full min-h-[320px] rounded-xl bg-gray-900" />
        </div>
      ) : (
        <div className="grid flex-1 grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="min-h-[320px]">
            <PathReplayMap points={chronological} />
          </div>
          <div className="min-h-[320px] overflow-y-auto rounded-xl border border-gray-800 bg-gray-900/40 thin-scrollbar">
            <HistoryTable points={points} />
          </div>
        </div>
      )}
    </div>
  );
}
