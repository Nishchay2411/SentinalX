import { useState } from "react";
import { Plus, Copy, Check, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useDeviceStore } from "@/store/useDeviceStore";
import { useToast } from "@/hooks/use-toast";
import { apiFetch } from "@/lib/api";

export function AddDeviceDialog() {
  const { toast } = useToast();
  const devices = useDeviceStore((s) => s.devices);
  const setDevices = useDeviceStore((s) => s.setDevices);
  const selectDevice = useDeviceStore((s) => s.selectDevice);

  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [issuedToken, setIssuedToken] = useState<{ id: number; token: string } | null>(null);
  const [copied, setCopied] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await apiFetch("/api/devices/register", {
        method: "POST",
        body: JSON.stringify({ device_name: name || "New device" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to register device.");

      setIssuedToken({ id: data.id, token: data.device_token });
      setDevices([
        {
          id: data.id,
          user_id: 0,
          device_name: data.device_name,
          device_token: data.device_token,
          fcm_token: null,
          status: "offline",
          last_seen: null,
          battery_level: null,
          sim_status: "active",
          sim_serial: null,
          network_type: null,
          home_latitude: null,
          home_longitude: null,
          failed_pin_attempts: 0,
          latest_location: null,
        },
        ...devices,
      ]);
      selectDevice(data.id);
    } catch (err) {
      toast({
        title: "Couldn't add device",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  function copyToken() {
    if (!issuedToken) return;
    navigator.clipboard.writeText(issuedToken.token);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleOpenChange(next: boolean) {
    setOpen(next);
    if (!next) {
      setTimeout(() => {
        setName("");
        setIssuedToken(null);
        setCopied(false);
      }, 150);
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="w-full">
          <Plus className="h-3.5 w-3.5" />
          Add device
        </Button>
      </DialogTrigger>
      <DialogContent>
        {!issuedToken ? (
          <>
            <DialogHeader>
              <DialogTitle>Register a new device</DialogTitle>
              <DialogDescription>
                Give it a name you&apos;ll recognize. You&apos;ll get a device token to
                configure in the companion app on the next step.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="device_name">Device name</Label>
                <Input
                  id="device_name"
                  placeholder="e.g. Nishchay's Pixel 8"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                />
              </div>
              <DialogFooter>
                <Button type="submit" disabled={isSubmitting}>
                  {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  Register device
                </Button>
              </DialogFooter>
            </form>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-green-500" />
                Device registered
              </DialogTitle>
              <DialogDescription>
                Copy this token into the device app&apos;s setup screen. It won&apos;t be shown
                again — you can always issue a new device if it&apos;s lost.
              </DialogDescription>
            </DialogHeader>
            <div className="flex items-center gap-2 rounded-md border border-gray-800 bg-gray-950 px-3 py-2">
              <code className="flex-1 truncate text-xs text-gray-300">{issuedToken.token}</code>
              <Button type="button" size="icon" variant="ghost" onClick={copyToken}>
                {copied ? <Check className="h-4 w-4 text-green-500" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
            <DialogFooter>
              <Button type="button" onClick={() => handleOpenChange(false)}>
                Done
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
