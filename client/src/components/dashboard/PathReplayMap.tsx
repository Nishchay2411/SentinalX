
import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Polyline, Marker, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { Play, Pause, SkipBack, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { LocationPoint } from "@/types";

const REPLAY_STEP_MS = 700;

const replayIcon = L.divIcon({
  className: "",
  html: `<span style="display:flex;height:16px;width:16px;border-radius:9999px;background:#6366f1;border:2px solid #0b1220;box-shadow:0 0 0 2px rgba(99,102,241,0.4);"></span>`,
  iconSize: [16, 16],
  iconAnchor: [8, 8],
});

function FitToBounds({ points }: { points: LocationPoint[] }) {
  const map = useMap();
  useEffect(() => {
    if (points.length === 0) return;
    if (points.length === 1) {
      map.setView([points[0].latitude, points[0].longitude], 15);
      return;
    }
    const bounds = L.latLngBounds(points.map((p) => [p.latitude, p.longitude]));
    map.fitBounds(bounds, { padding: [32, 32] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points.length]);
  return null;
}

function FollowMarker({ point }: { point: LocationPoint }) {
  const map = useMap();
  useEffect(() => {
    map.panTo([point.latitude, point.longitude], { animate: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [point.id]);
  return null;
}

/**
 * Renders a chronological (oldest -> newest) trail as a polyline, plus a
 * "simple path replay": a single marker that steps through the recorded
 * points, either via the slider or the play button.
 */
export function PathReplayMap({ points }: { points: LocationPoint[] }) {
  const [index, setIndex] = useState(points.length - 1);
  const [isPlaying, setIsPlaying] = useState(false);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setIndex(points.length - 1);
  }, [points.length]);

  useEffect(() => {
    if (!isPlaying) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      return;
    }
    intervalRef.current = setInterval(() => {
      setIndex((prev) => {
        if (prev >= points.length - 1) {
          setIsPlaying(false);
          return prev;
        }
        return prev + 1;
      });
    }, REPLAY_STEP_MS);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isPlaying, points.length]);

  if (points.length === 0) {
    return (
      <div className="flex h-full items-center justify-center rounded-xl border border-gray-800 bg-gray-900/40 text-sm text-gray-500">
        No location history for this device yet.
      </div>
    );
  }

  const current = points[Math.min(index, points.length - 1)];
  const trail = points.map((p) => [p.latitude, p.longitude] as [number, number]);

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="relative min-h-[320px] flex-1 overflow-hidden rounded-xl border border-gray-800">
        <MapContainer center={trail[0]} zoom={14} scrollWheelZoom className="h-full w-full">
          <TileLayer
            url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
            subdomains={["a", "b", "c", "d"]}
            maxZoom={19}
          />
          <Polyline positions={trail} pathOptions={{ color: "#6366f1", weight: 3, opacity: 0.7 }} />
          <Marker position={[current.latitude, current.longitude]} icon={replayIcon} />
          <FitToBounds points={points} />
          <FollowMarker point={current} />
        </MapContainer>
      </div>

      <div className="flex items-center gap-3 rounded-lg border border-gray-800 bg-gray-900/60 px-3 py-2.5">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIndex((i) => Math.max(0, i - 1))}
          disabled={index === 0}
        >
          <SkipBack className="h-4 w-4" />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          onClick={() => setIsPlaying((p) => !p)}
          disabled={points.length < 2}
        >
          {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIndex((i) => Math.min(points.length - 1, i + 1))}
          disabled={index === points.length - 1}
        >
          <SkipForward className="h-4 w-4" />
        </Button>

        <input
          type="range"
          min={0}
          max={Math.max(points.length - 1, 0)}
          value={index}
          onChange={(e) => {
            setIsPlaying(false);
            setIndex(Number(e.target.value));
          }}
          className="flex-1 accent-sentinel-indigo"
        />

        <span className="w-36 shrink-0 text-right font-mono text-xs text-gray-400">
          {new Date(current.timestamp).toLocaleString()}
        </span>
      </div>
    </div>
  );
}
