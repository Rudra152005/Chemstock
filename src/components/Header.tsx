'use client';

import React from 'react';
import Link from 'next/link';
import { useSession, signOut } from 'next-auth/react';
import { usePathname } from 'next/navigation';
import { Beaker, LogOut, User, LayoutDashboard, Database, FileSpreadsheet, ClipboardList, Shield } from 'lucide-react';

export default function Header() {
  const { data: session } = useSession();
  const pathname = usePathname();

  const isAdmin = session?.user?.role === 'ADMIN';

  const navItems = isAdmin
    ? [
        { name: 'Admin Dashboard', href: '/admin', icon: LayoutDashboard },
        { name: 'Product Catalog', href: '/dashboard', icon: Database },
      ]
    : [
        { name: 'Seller Catalog', href: '/dashboard', icon: Database },
      ];

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-slate-100 px-6 py-4 flex items-center justify-between sticky top-0 z-40 shadow-md">
      <div className="flex items-center gap-6">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg text-white">
          <Beaker className="w-6 h-6 text-emerald-400" />
          <span>Chemstock</span>
        </Link>

        <nav className="hidden md:flex items-center gap-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400'
                    : 'text-slate-355 hover:text-slate-100 hover:bg-slate-850'
                }`}
              >
                <Icon className="w-4 h-4" />
                {item.name}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="flex items-center gap-4">
        {session?.user && (
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-sm font-bold text-white leading-none">{session.user.name}</span>
              <span className="text-[10px] font-semibold text-slate-450 uppercase flex items-center gap-1 mt-0.5">
                {isAdmin ? (
                  <>
                    <Shield className="w-3 h-3 text-emerald-400" />
                    Admin
                  </>
                ) : (
                  'Seller/User'
                )}
              </span>
            </div>
            <div className="w-8 h-8 rounded-full bg-slate-800 border border-slate-750 flex items-center justify-center text-emerald-400 text-sm font-bold shadow-inner">
              <User className="w-4 h-4" />
            </div>
            <button
              onClick={() => signOut({ callbackUrl: '/auth' })}
              title="Sign Out"
              className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 rounded-lg transition-all"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
