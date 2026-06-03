"use client";

import { Bell } from "lucide-react";

interface HeaderProps {
  userName: string;
  userRole: string;
  title?: string;
}

export function Header({ userName, userRole, title }: HeaderProps) {
  const initials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-white/[0.06] bg-[#0a0a0a]/80 backdrop-blur-md px-6">
      {/* Page title */}
      <h1 className="text-sm font-semibold text-white">
        {title ?? "Dashboard"}
      </h1>

      {/* Right side */}
      <div className="flex items-center gap-3">
        <button className="relative flex h-8 w-8 items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors">
          <Bell className="h-4 w-4" />
        </button>

        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-600 text-xs font-semibold text-white">
            {initials}
          </div>
          <div className="hidden sm:block">
            <p className="text-xs font-medium text-white leading-none">{userName}</p>
            <p className="text-[11px] text-zinc-500 capitalize mt-0.5">
              {userRole.toLowerCase()}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
