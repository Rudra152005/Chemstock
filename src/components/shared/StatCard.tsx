import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  trend?: { value: number; label: string };
  className?: string;
  accent?: "indigo" | "emerald" | "amber" | "rose";
}

const ACCENT_CLASSES = {
  indigo: {
    icon: "bg-indigo-600/15 text-indigo-400",
    border: "border-indigo-500/20",
  },
  emerald: {
    icon: "bg-emerald-600/15 text-emerald-400",
    border: "border-emerald-500/20",
  },
  amber: {
    icon: "bg-amber-600/15 text-amber-400",
    border: "border-amber-500/20",
  },
  rose: {
    icon: "bg-rose-600/15 text-rose-400",
    border: "border-rose-500/20",
  },
};

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  trend,
  className,
  accent = "indigo",
}: StatCardProps) {
  const colors = ACCENT_CLASSES[accent];

  return (
    <div
      className={cn(
        "rounded-xl border border-white/[0.06] bg-white/[0.03] p-5 transition-all duration-200 hover:bg-white/[0.05] hover:border-white/[0.1]",
        className
      )}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-zinc-500 uppercase tracking-wider">
            {title}
          </p>
          <p className="mt-2 text-2xl font-bold text-white tabular-nums truncate">
            {value}
          </p>
          {subtitle && (
            <p className="mt-1 text-xs text-zinc-500 truncate">{subtitle}</p>
          )}
          {trend && (
            <p
              className={cn(
                "mt-2 text-xs font-medium",
                trend.value >= 0 ? "text-emerald-400" : "text-rose-400"
              )}
            >
              {trend.value >= 0 ? "↑" : "↓"} {Math.abs(trend.value)}%{" "}
              <span className="text-zinc-500 font-normal">{trend.label}</span>
            </p>
          )}
        </div>
        <div
          className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg",
            colors.icon
          )}
        >
          {icon}
        </div>
      </div>
    </div>
  );
}
