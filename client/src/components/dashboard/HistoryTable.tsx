
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { LocationPoint } from "@/types";

export function HistoryTable({ points }: { points: LocationPoint[] }) {
  if (points.length === 0) {
    return (
      <p className="rounded-md border border-dashed border-gray-800 px-3 py-8 text-center text-sm text-gray-500">
        No location history for this device yet.
      </p>
    );
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Timestamp</TableHead>
          <TableHead>Latitude</TableHead>
          <TableHead>Longitude</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {points.map((point) => (
          <TableRow key={point.id}>
            <TableCell className="whitespace-nowrap text-xs text-gray-300">
              {new Date(point.timestamp).toLocaleString()}
            </TableCell>
            <TableCell className="font-mono text-xs">{point.latitude.toFixed(6)}</TableCell>
            <TableCell className="font-mono text-xs">{point.longitude.toFixed(6)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
