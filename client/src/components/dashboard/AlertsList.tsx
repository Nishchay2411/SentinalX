import { useEffect } from "react";
import { Bell } from "lucide-react";
import { useDeviceStore } from "@/store/useDeviceStore";
import { formatRelativeTime } from "@/lib/utils";
import { alertLabel, getAlertSeverity, severityDotClass } from "@/lib/alerts";
import { apiFetch } from "@/lib/api";

export function AlertsList() {
  const selectedDeviceId = useDeviceStore((s) => s.selectedDeviceId);
  const alerts = useDeviceStore((s) => s.alerts);
  const setAlerts = useDeviceStore((s) => s.setAlerts);

  useEffect(() => {
    if (!selectedDeviceId) return;
    let cancelled = false;

    (async () => {
      try {
        const res = await apiFetch(`/api/alerts/${selectedDeviceId}?limit=3`);
        const data = await res.json();
        if (!cancelled && res.ok) setAlerts(data.alerts);
      } catch (err) {
        console.error("Failed to load alerts:", err);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedDeviceId, setAlerts]);

  return (
    <div className="space-y-2">
      <h3 className="flex items-center gap-1.5 px-1 text-xs font-semibold uppercase tracking-wider text-gray-500">
        <Bell className="h-3.5 w-3.5" />
        Recent alerts
      </h3>

      {alerts.length === 0 ? (
        <p className="rounded-md border border-dashed border-gray-800 px-3 py-4 text-center text-xs text-gray-500">
          No alerts yet. You&apos;ll see security events here.
        </p>
      ) : (
        <ul className="space-y-1">
          {alerts.slice(0, 3).map((alert) => (
            <li
              key={alert.id}
              className="flex items-start gap-2 rounded-md px-2 py-1.5 hover:bg-gray-800/60"
            >
              <span
                className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${severityDotClass[getAlertSeverity(alert.type)]}`}
                aria-hidden
              />
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-gray-200">
                  {alertLabel(alert.type)}
                </p>
                <p className="truncate text-[11px] text-gray-500">{alert.message}</p>
                <p className="text-[10px] text-gray-600">{formatRelativeTime(alert.created_at)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
