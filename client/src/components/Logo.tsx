import { ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({ className, iconOnly = false }: { className?: string; iconOnly?: boolean }) {
  return (
    <div className={cn("flex items-center gap-2", className)}>
      <span className="relative flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sentinel-indigo to-violet-600 shadow-lg shadow-sentinel-indigo/20">
        <ShieldCheck className="h-[18px] w-[18px] text-white" strokeWidth={2.4} />
      </span>
      {!iconOnly && (
        <span className="text-lg font-semibold tracking-tight text-white">
          Sentinal<span className="text-sentinel-indigo">X</span>
        </span>
      )}
    </div>
  );
}
