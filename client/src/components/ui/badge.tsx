import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-sentinel-indigo text-white",
        secondary: "border-transparent bg-gray-800 text-gray-200",
        online: "border-green-500/30 bg-green-500/10 text-green-400",
        offline: "border-red-500/30 bg-red-500/10 text-red-400",
        warning: "border-amber-500/30 bg-amber-500/10 text-amber-400",
        outline: "border-gray-700 text-gray-300",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
