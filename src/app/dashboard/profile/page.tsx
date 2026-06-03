'use client';

import React from 'react';
import { useSession } from 'next-auth/react';
import Header from '@/components/Header';
import { User, Mail, Shield, Calendar, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function ProfilePage() {
  const { data: session } = useSession();

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col text-slate-100 font-sans">
      <Header />

      <main className="flex-1 max-w-xl w-full mx-auto p-6 flex flex-col justify-center">
        <div className="mb-6">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-450 hover:text-emerald-450 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
        </div>

        <div className="bg-slate-900 border border-slate-850 rounded-2xl p-6 shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl pointer-events-none" />
          
          <div className="flex flex-col items-center text-center pb-6 border-b border-slate-850">
            <div className="w-20 h-20 rounded-full bg-slate-850 border border-slate-750 flex items-center justify-center text-emerald-400 font-bold shadow-inner mb-4">
              <User className="w-10 h-10" />
            </div>
            <h2 className="text-xl font-extrabold text-white">{session?.user?.name || 'Chemstock User'}</h2>
            <p className="text-xs text-slate-550 mt-1 uppercase tracking-wider font-semibold">
              {session?.user?.role === 'ADMIN' ? 'Administrator' : 'Sales Representative'}
            </p>
          </div>

          <div className="py-6 space-y-4">
            <div className="flex items-center gap-3.5 p-3.5 bg-slate-950/65 rounded-xl border border-slate-850">
              <Mail className="w-5 h-5 text-emerald-400" />
              <div>
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-bold">Email Address</span>
                <span className="text-sm font-semibold text-slate-200">{session?.user?.email}</span>
              </div>
            </div>

            <div className="flex items-center gap-3.5 p-3.5 bg-slate-950/65 rounded-xl border border-slate-850">
              <Shield className="w-5 h-5 text-emerald-400" />
              <div>
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-bold">Account Access Role</span>
                <span className="text-sm font-semibold text-slate-200">{session?.user?.role}</span>
              </div>
            </div>

            <div className="flex items-center gap-3.5 p-3.5 bg-slate-950/65 rounded-xl border border-slate-850">
              <Calendar className="w-5 h-5 text-emerald-400" />
              <div>
                <span className="text-[10px] text-slate-500 uppercase tracking-wider block font-bold">System Privileges</span>
                <span className="text-sm font-semibold text-slate-200">
                  {session?.user?.role === 'ADMIN'
                    ? 'Full read/write, SKU CRUD, role assignments, inventory replenishment'
                    : 'Search products, compile quotations, submit orders, check stock levels'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
