import { cn } from "@/lib/utils";
import { OrderStatus } from "@prisma/client";

const STATUS_CONFIG: Record<
  OrderStatus,
  { label: string; className: string }
> = {
  PENDING: {
    label: "Pending",
    className: "bg-amber-500/15 text-amber-400 border-amber-500/25",
  },
  APPROVED: {
    label: "Approved",
    className: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25",
  },
  REJECTED: {
    label: "Rejected",
    className: "bg-rose-500/15 text-rose-400 border-rose-500/25",
  },
  FULFILLED: {
    label: "Fulfilled",
    className: "bg-indigo-500/15 text-indigo-400 border-indigo-500/25",
  },
  CANCELLED: {
    label: "Cancelled",
    className: "bg-zinc-500/15 text-zinc-400 border-zinc-500/25",
  },
};

interface StatusBadgeProps {
  status: OrderStatus;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium",
        config.className,
        className
      )}
    >
      <span className="mr-1.5 h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {config.label}
    </span>
  );
}
