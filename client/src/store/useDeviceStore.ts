import { create } from "zustand";
import type { Alert, DeviceWithLocation, LocationPoint } from "@/types";

interface DeviceStoreState {
  devices: DeviceWithLocation[];
  selectedDeviceId: number | null;
  alerts: Alert[];
  isLoadingDevices: boolean;

  setDevices: (devices: DeviceWithLocation[]) => void;
  selectDevice: (deviceId: number) => void;
  setLoadingDevices: (loading: boolean) => void;

  /** Merge a live location push into the matching device. */
  applyLocationUpdate: (
    deviceId: number,
    location: Pick<LocationPoint, "latitude" | "longitude" | "timestamp">,
    extra?: { battery_level?: number; network_type?: string; status?: "online" | "offline" }
  ) => void;

  setDeviceStatus: (deviceId: number, status: "online" | "offline") => void;

  setAlerts: (alerts: Alert[]) => void;
  prependAlert: (alert: Alert) => void;

  selectedDevice: () => DeviceWithLocation | undefined;
}

export const useDeviceStore = create<DeviceStoreState>((set, get) => ({
  devices: [],
  selectedDeviceId: null,
  alerts: [],
  isLoadingDevices: true,

  setDevices: (devices) =>
    set((state) => ({
      devices,
      selectedDeviceId: state.selectedDeviceId ?? devices[0]?.id ?? null,
    })),

  selectDevice: (deviceId) => set({ selectedDeviceId: deviceId, alerts: [] }),

  setLoadingDevices: (loading) => set({ isLoadingDevices: loading }),

  applyLocationUpdate: (deviceId, location, extra) =>
    set((state) => ({
      devices: state.devices.map((d) =>
        d.id === deviceId
          ? {
              ...d,
              status: extra?.status ?? "online",
              last_seen: location.timestamp,
              battery_level: extra?.battery_level ?? d.battery_level,
              network_type: extra?.network_type ?? d.network_type,
              latest_location: {
                id: d.latest_location?.id ?? 0,
                device_id: deviceId,
                latitude: location.latitude,
                longitude: location.longitude,
                timestamp: location.timestamp,
              },
            }
          : d
      ),
    })),

  setDeviceStatus: (deviceId, status) =>
    set((state) => ({
      devices: state.devices.map((d) => (d.id === deviceId ? { ...d, status } : d)),
    })),

  setAlerts: (alerts) => set({ alerts }),

  prependAlert: (alert) =>
    set((state) => ({ alerts: [alert, ...state.alerts].slice(0, 20) })),

  selectedDevice: () => {
    const { devices, selectedDeviceId } = get();
    return devices.find((d) => d.id === selectedDeviceId);
  },
}));
