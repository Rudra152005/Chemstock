import React from 'react';
import Link from 'next/link';
import { Beaker, ShieldCheck, RefreshCw, BarChart3, ChevronRight, FileSpreadsheet, ClipboardList } from 'lucide-react';

export default function Home() {
  return (
    <div className="flex flex-col flex-1 bg-slate-950 text-slate-100 overflow-hidden relative font-sans">
      {/* Background radial glows */}
      <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-emerald-500/10 rounded-full blur-[120px] -z-10" />
      <div className="absolute bottom-0 right-1/4 w-[500px] h-[500px] bg-cyan-500/10 rounded-full blur-[120px] -z-10" />

      {/* Header */}
      <header className="sticky top-0 bg-slate-950/80 backdrop-blur-md border-b border-slate-950/20 px-6 py-4 flex items-center justify-between z-50">
        <div className="flex items-center gap-2">
          <Beaker className="w-8 h-8 text-emerald-400 animate-pulse" />
          <span className="text-xl font-bold tracking-tight text-white bg-clip-text">Chemstock</span>
        </div>
        <Link
          href="/auth"
          className="flex items-center gap-1.5 px-4 py-2 bg-emerald-500/10 border border-emerald-500/25 hover:bg-emerald-500/20 text-emerald-400 font-semibold text-sm rounded-xl transition-all"
        >
          Sign In
          <ChevronRight className="w-4 h-4" />
        </Link>
      </header>

      {/* Hero */}
      <main className="flex-1 flex flex-col justify-center max-w-6xl mx-auto px-6 py-16 md:py-24 text-center items-center">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-950/80 border border-emerald-900/60 text-emerald-400 text-xs font-semibold mb-6">
          <ShieldCheck className="w-4 h-4" /> Hackathon Submission Ready
        </div>

        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-white max-w-4xl leading-tight">
          Smarter Inventory & <span className="bg-gradient-to-r from-emerald-400 to-cyan-400 bg-clip-text text-transparent">Order Flow</span> for Chemicals
        </h1>

        <p className="mt-6 text-lg text-slate-400 max-w-2xl leading-relaxed">
          High-precision volumetric & weight unit conversion system built on Neon PostgreSQL, Prisma ORM, and Next.js. Streamlined for labs, suppliers, and distributors.
        </p>

        <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
          <Link
            href="/auth"
            className="px-8 py-3 bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-base rounded-xl transition-all shadow-lg shadow-emerald-400/20 hover:scale-[1.02]"
          >
            Launch System
          </Link>
          <a
            href="#features"
            className="px-8 py-3 bg-slate-900 border border-slate-800 hover:bg-slate-850 hover:text-white text-slate-300 font-semibold text-base rounded-xl transition-all"
          >
            Explore Features
          </a>
        </div>

        {/* Feature Grid */}
        <section id="features" className="mt-24 md:mt-32 w-full grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
          {/* Card 1 */}
          <div className="p-6 bg-slate-900/50 backdrop-blur-sm border border-slate-850 rounded-2xl hover:border-slate-800 transition-all flex flex-col gap-4">
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl w-fit">
              <RefreshCw className="w-6 h-6 text-emerald-400" />
            </div>
            <h3 className="text-lg font-bold text-white">Unit Conversion System</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Handles multi-unit calculations instantly (e.g. 2 kg to 2000 g). Stores weights in grams, volumes in milliliters, and counts in items with PostgreSQL decimal precision.
            </p>
          </div>

          {/* Card 2 */}
          <div className="p-6 bg-slate-900/50 backdrop-blur-sm border border-slate-850 rounded-2xl hover:border-slate-800 transition-all flex flex-col gap-4">
            <div className="p-3 bg-cyan-500/10 border border-cyan-500/20 rounded-xl w-fit">
              <FileSpreadsheet className="w-6 h-6 text-cyan-400" />
            </div>
            <h3 className="text-lg font-bold text-white">Instant Quotation Engine</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Select products, input quantities in any unit (g, kg, mL, L, items), preview dynamic prices, and compile printable quotations that convert to orders with a single click.
            </p>
          </div>

          {/* Card 3 */}
          <div className="p-6 bg-slate-900/50 backdrop-blur-sm border border-slate-850 rounded-2xl hover:border-slate-800 transition-all flex flex-col gap-4">
            <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-xl w-fit">
              <BarChart3 className="w-6 h-6 text-indigo-400" />
            </div>
            <h3 className="text-lg font-bold text-white">Role-Based Dashboards</h3>
            <p className="text-sm text-slate-400 leading-relaxed">
              Fully isolated routing: Admins perform product CRUD, stock updates, user roles, and order approvals. Sellers search catalogs, build quotes, and place orders.
            </p>
          </div>
        </section>

        {/* Tech Stack Info */}
        <section className="mt-20 md:mt-28 py-10 border-t border-slate-900 w-full">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-6">Powered by Industry Standards</p>
          <div className="flex flex-wrap justify-center items-center gap-x-8 gap-y-4 text-sm font-semibold text-slate-400">
            <span>Next.js 15</span>
            <span className="w-1.5 h-1.5 rounded-full bg-slate-800" />
            <span>TypeScript</span>
            <span className="w-1.5 h-1.5 rounded-full bg-slate-800" />
            <span>Neon Serverless PostgreSQL</span>
            <span className="w-1.5 h-1.5 rounded-full bg-slate-800" />
            <span>Prisma ORM</span>
            <span className="w-1.5 h-1.5 rounded-full bg-slate-800" />
            <span>NextAuth.js</span>
            <span className="w-1.5 h-1.5 rounded-full bg-slate-800" />
            <span>Tailwind CSS</span>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="py-6 border-t border-slate-950 bg-slate-950 text-center text-xs text-slate-650">
        &copy; {new Date().getFullYear()} Chemstock Inc. All rights reserved.
      </footer>
    </div>
  );
}
