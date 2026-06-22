import { Radio } from "lucide-react";

export function LiveBadge({ live }: { live: boolean }) {
  return (
    <div
      className="pointer-events-none absolute right-4 top-4 z-[1000] flex items-center gap-1.5 rounded-full border border-gray-800 bg-gray-950/80 px-3 py-1.5 text-xs font-medium text-gray-200 shadow-lg backdrop-blur-sm"
    >
      <span className="relative flex h-2 w-2">
        <span
          className={`absolute inline-flex h-full w-full rounded-full ${live ? "bg-green-400 animate-pulse-ring" : "bg-gray-600"}`}
        />
        <span
          className={`relative inline-flex h-2 w-2 rounded-full ${live ? "bg-green-500" : "bg-gray-500"}`}
        />
      </span>
      <Radio className="h-3 w-3 text-gray-400" />
      {live ? "Live tracking" : "Offline"}
    </div>
  );
}
