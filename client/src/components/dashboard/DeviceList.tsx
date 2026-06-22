
import { Smartphone } from "lucide-react";
import { useDeviceStore } from "@/store/useDeviceStore";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export function DeviceList() {
  const devices = useDeviceStore((s) => s.devices);
  const isLoading = useDeviceStore((s) => s.isLoadingDevices);
  const selectedDeviceId = useDeviceStore((s) => s.selectedDeviceId);
  const selectDevice = useDeviceStore((s) => s.selectDevice);

  if (isLoading) {
    return (
      <div className="space-y-2">
        {[0, 1].map((i) => (
          <Skeleton key={i} className="h-12 w-full rounded-md bg-gray-800/60" />
        ))}
      </div>
    );
  }

  if (devices.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-gray-800 px-3 py-4 text-center text-xs text-gray-500">
        No devices registered yet.
      </p>
    );
  }

  return (
    <ul className="space-y-1">
      {devices.map((device) => {
        const isSelected = device.id === selectedDeviceId;
        return (
          <li key={device.id}>
            <button
              type="button"
              onClick={() => selectDevice(device.id)}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-md border px-2.5 py-2 text-left transition-colors",
                isSelected
                  ? "border-sentinel-indigo/40 bg-sentinel-indigo/10"
                  : "border-transparent hover:bg-gray-800/60"
              )}
            >
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-md",
                  isSelected ? "bg-sentinel-indigo/20" : "bg-gray-800"
                )}
              >
                <Smartphone
                  className={cn("h-4 w-4", isSelected ? "text-sentinel-indigo" : "text-gray-400")}
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-gray-100">
                  {device.device_name || `Device #${device.id}`}
                </span>
              </span>
              <Badge
                variant={device.status === "online" ? "online" : "offline"}
                className="shrink-0"
              >
                {device.status}
              </Badge>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
