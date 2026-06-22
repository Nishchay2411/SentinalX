import { useState } from "react";
import { Link } from "react-router-dom";
import { Siren, Lock, Camera, Mic, History, Trash2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useDeviceStore } from "@/store/useDeviceStore";
import { useToast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api";
import type { CommandType } from "@/types";

const COMMAND_LABEL: Record<CommandType, string> = {
  alarm: "Alarm triggered",
  lock: "Lock command sent",
  wipe: "Wipe command sent",
  camera: "Photo request sent",
  mic: "Audio recording requested",
};

export function QuickActions() {
  const device = useDeviceStore((s) => s.selectedDevice());
  const { toast } = useToast();
  const [pending, setPending] = useState<CommandType | null>(null);

  async function sendCommand(type: CommandType) {
    if (!device) return;
    setPending(type);
    try {
      const res = await apiFetch("/api/commands", {
        method: "POST",
        body: JSON.stringify({ device_id: device.id, type }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Command failed");
      }

      toast({
        title: COMMAND_LABEL[type],
        description:
          device.status === "online"
            ? "Waiting for the device to confirm."
            : "Device is offline — it'll run as soon as it reconnects.",
      });
    } catch (err) {
      toast({
        title: "Couldn't send command",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "destructive",
      });
    } finally {
      setPending(null);
    }
  }

  const disabled = !device;

  return (
    <div className="flex h-full flex-col">
      <h3 className="mb-3 px-1 text-xs font-semibold uppercase tracking-wider text-gray-500">
        Quick actions
      </h3>

      <div className="flex flex-1 flex-col gap-2">
        <Button
          variant="warning"
          className="justify-start"
          disabled={disabled || pending === "alarm"}
          onClick={() => sendCommand("alarm")}
        >
          {pending === "alarm" ? <Loader2 className="animate-spin" /> : <Siren />}
          Trigger alarm
        </Button>

        <Button
          variant="destructive"
          className="justify-start"
          disabled={disabled || pending === "lock"}
          onClick={() => sendCommand("lock")}
        >
          {pending === "lock" ? <Loader2 className="animate-spin" /> : <Lock />}
          Lock device
        </Button>

        <Button
          variant="secondary"
          className="justify-start"
          disabled={disabled || pending === "camera"}
          onClick={() => sendCommand("camera")}
        >
          {pending === "camera" ? <Loader2 className="animate-spin" /> : <Camera />}
          Take photo
        </Button>

        <Button
          variant="secondary"
          className="justify-start"
          disabled={disabled || pending === "mic"}
          onClick={() => sendCommand("mic")}
        >
          {pending === "mic" ? <Loader2 className="animate-spin" /> : <Mic />}
          Record audio
        </Button>

        <Button variant="outline" className="justify-start" asChild>
          <Link to="/dashboard/history">
            <History />
            Location history
          </Link>
        </Button>

        <div className="mt-auto pt-2">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" className="w-full justify-start" disabled={disabled}>
                <Trash2 />
                Wipe device
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Wipe this device?</AlertDialogTitle>
                <AlertDialogDescription>
                  This erases all data on{" "}
                  <span className="font-medium text-gray-300">
                    {device?.device_name || "this device"}
                  </span>{" "}
                  the next time it checks in. This action can&apos;t be undone — make sure the
                  device is actually lost or stolen before continuing.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={() => sendCommand("wipe")}>
                  Yes, wipe device
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </div>
  );
}
