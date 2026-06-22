import { LogOut } from "lucide-react";
import { Logo } from "@/components/Logo";
import { DeviceList } from "@/components/dashboard/DeviceList";
import { DeviceInfoCard } from "@/components/dashboard/DeviceInfoCard";
import { AlertsList } from "@/components/dashboard/AlertsList";
import { AddDeviceDialog } from "@/components/dashboard/AddDeviceDialog";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { useDeviceStore } from "@/store/useDeviceStore";
import { useAuth } from "@/context/AuthContext";

export function Sidebar() {
  const { user, logout } = useAuth();
  const selectedDevice = useDeviceStore((s) => s.selectedDevice());

  return (
    <div className="flex h-full flex-col gap-4 overflow-y-auto px-3 py-4 thin-scrollbar">
      <div className="flex items-center justify-between px-1">
        <Logo />
      </div>

      <AddDeviceDialog />

      <div>
        <h3 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-gray-500">
          Devices
        </h3>
        <DeviceList />
      </div>

      {selectedDevice && (
        <div>
          <h3 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wider text-gray-500">
            Device info
          </h3>
          <DeviceInfoCard />
        </div>
      )}

      <AlertsList />

      <Separator className="mt-auto bg-gray-800" />

      <div className="flex items-center justify-between px-1 pb-1">
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-gray-300">{user?.name || user?.email}</p>
          <p className="truncate text-[11px] text-gray-500">{user?.email}</p>
        </div>
        <Button variant="ghost" size="icon" title="Sign out" onClick={() => logout()}>
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
