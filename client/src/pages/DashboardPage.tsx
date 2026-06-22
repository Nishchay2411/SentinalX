import { useDeviceStore } from "@/store/useDeviceStore";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { MapView } from "@/components/dashboard/MapView";

// Note: the Next.js version wrapped MapView in next/dynamic(..., { ssr:
// false }) because react-leaflet touches `window` at import time, which
// breaks server rendering. A Vite SPA never renders on the server, so
// that workaround isn't needed here — MapView can just be imported
// directly.
export function DashboardPage() {
  const isLoading = useDeviceStore((s) => s.isLoadingDevices);
  const hasDevices = useDeviceStore((s) => s.devices.length > 0);

  if (!isLoading && !hasDevices) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-6 text-center">
        <p className="text-sm font-medium text-gray-300">No devices yet</p>
        <p className="max-w-xs text-xs text-gray-500">
          Use &ldquo;Add device&rdquo; in the sidebar to register your first device and get a
          token for the companion app.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-4 p-4 lg:flex-row">
      <div className="min-h-[420px] flex-1">
        <MapView />
      </div>
      <div className="w-full shrink-0 rounded-xl border border-gray-800 bg-gray-900/40 p-3 lg:w-[200px]">
        <QuickActions />
      </div>
    </div>
  );
}
