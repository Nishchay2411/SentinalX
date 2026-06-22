export type DeviceStatus = "online" | "offline";
export type SimStatus = "active" | "removed" | "changed";
export type CommandType = "alarm" | "lock" | "wipe" | "camera" | "mic";
export type CommandStatus = "pending" | "executed";

export interface Device {
  id: number;
  user_id: number;
  device_name: string | null;
  device_token: string;
  fcm_token: string | null;
  status: DeviceStatus;
  last_seen: string | null;
  battery_level: number | null;
  sim_status: SimStatus;
  sim_serial: string | null;
  network_type: string | null;
  home_latitude: number | null;
  home_longitude: number | null;
  failed_pin_attempts: number;
}

export interface LocationPoint {
  id: number;
  device_id: number;
  latitude: number;
  longitude: number;
  timestamp: string;
}

export interface Command {
  id: number;
  device_id: number;
  type: CommandType;
  status: CommandStatus;
  created_at: string;
}

export interface Alert {
  id: number;
  device_id: number;
  type: string;
  message: string;
  created_at: string;
}

export interface DeviceWithLocation extends Device {
  latest_location: LocationPoint | null;
}
