export type AlertSeverity = "critical" | "warning" | "info";

/**
 * Maps an alert's `type` column to a severity bucket, which in turn
 * decides the colored dot shown next to it (red / yellow / green).
 */
export function getAlertSeverity(type: string): AlertSeverity {
  switch (type) {
    case "security":
    case "sim_change":
    case "wipe":
      return "critical";
    case "offline":
      return "warning";
    case "online":
    default:
      return "info";
  }
}

export const severityDotClass: Record<AlertSeverity, string> = {
  critical: "bg-red-500",
  warning: "bg-yellow-500",
  info: "bg-green-500",
};

export function alertLabel(type: string): string {
  switch (type) {
    case "security":
      return "Security";
    case "sim_change":
      return "SIM change";
    case "offline":
      return "Offline";
    case "online":
      return "Online";
    case "wipe":
      return "Wipe";
    default:
      return type.charAt(0).toUpperCase() + type.slice(1);
  }
}
