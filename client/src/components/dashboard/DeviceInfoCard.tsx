
import { Battery, BatteryLow, SignalHigh, Nfc, Clock } from "lucide-react";
import { useDeviceStore } from "@/store/useDeviceStore";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatRelativeTime } from "@/lib/utils";

export function DeviceInfoCard() {
  const device = useDeviceStore((s) => s.selectedDevice());

  if (!device) return null;

  const battery = device.battery_level;
  const BatteryIcon = battery !== null && battery <= 20 ? BatteryLow : Battery;

  return (
    <Card className="border-gray-800 bg-gray-900/40">
      <CardContent className="grid grid-cols-2 gap-3 p-3">
        <Stat
          icon={<BatteryIcon className={`h-3.5 w-3.5 ${battery !== null && battery <= 20 ? "text-red-400" : "text-gray-400"}`} />}
          label="Battery"
          value={battery !== null ? `${battery}%` : "—"}
        />
        <Stat
          icon={<SignalHigh className="h-3.5 w-3.5 text-gray-400" />}
          label="Network"
          value={device.network_type || "—"}
        />
        <Stat
          icon={<Nfc className="h-3.5 w-3.5 text-gray-400" />}
          label="SIM"
          value={
            <Badge
              variant={device.sim_status === "changed" ? "offline" : "online"}
              className="px-1.5 py-0 text-[10px]"
            >
              {device.sim_status}
            </Badge>
          }
        />
        <Stat
          icon={<Clock className="h-3.5 w-3.5 text-gray-400" />}
          label="Last seen"
          value={formatRelativeTime(device.last_seen)}
        />
      </CardContent>
    </Card>
  );
}

function Stat({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="space-y-0.5">
      <div className="flex items-center gap-1 text-[10px] uppercase tracking-wide text-gray-500">
        {icon}
        {label}
      </div>
      <div className="text-xs font-medium text-gray-200">{value}</div>
    </div>
  );
}
