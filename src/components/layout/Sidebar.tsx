"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  FileText,
  Warehouse,
  Settings,
  Beaker,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles?: string[];
}

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/dashboard/products", label: "Products", icon: Package },
  {
    href: "/dashboard/inventory",
    label: "Inventory",
    icon: Warehouse,
    roles: ["ADMIN"],
  },
  {
    href: "/dashboard/quotations/new",
    label: "New Quotation",
    icon: FileText,
    roles: ["SELLER"],
  },
  { href: "/dashboard/quotations", label: "Quotations", icon: FileText },
  { href: "/dashboard/orders", label: "Orders", icon: ShoppingCart },
];

interface SidebarProps {
  role: string;
}

export function Sidebar({ role }: SidebarProps) {
  const pathname = usePathname();

  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.roles || item.roles.includes(role)
  );

  return (
    <aside className="fixed left-0 top-0 z-30 h-full w-64 border-r border-white/[0.06] bg-[#0f0f0f] flex flex-col">
      {/* Logo */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-white/[0.06]">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600">
          <Beaker className="h-5 w-5 text-white" />
        </div>
        <div>
          <p className="text-sm font-semibold text-white">ChemStock Pro</p>
          <p className="text-[11px] text-zinc-500 capitalize">{role.toLowerCase()} panel</p>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-0.5">
        {visibleItems.map((item) => {
          const isActive =
            item.href === "/dashboard"
              ? pathname === "/dashboard"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150",
                isActive
                  ? "bg-indigo-600/20 text-indigo-400 border border-indigo-500/30"
                  : "text-zinc-400 hover:text-white hover:bg-white/[0.05]"
              )}
            >
              <Icon
                className={cn(
                  "h-4 w-4 shrink-0",
                  isActive ? "text-indigo-400" : "text-zinc-500"
                )}
              />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="px-3 py-4 border-t border-white/[0.06]">
        <Link
          href="/api/auth/signout"
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-400 hover:text-white hover:bg-white/[0.05] transition-all"
        >
          <Settings className="h-4 w-4 text-zinc-500" />
          Sign Out
        </Link>
      </div>
    </aside>
  );
}
