import { Metadata } from "next";
import { auth } from "@/lib/auth";
import { getAdminStats, getSellerStats } from "@/actions/orders";
import { getQuotations } from "@/actions/quotations";
import { StatCard } from "@/components/shared/StatCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { formatINR } from "@/lib/pricing";
import { formatDateTime } from "@/lib/utils";
import {
  Package,
  ShoppingCart,
  TrendingUp,
  Warehouse,
  FileText,
  Clock,
} from "lucide-react";
import Link from "next/link";
import { OrderStatus } from "@prisma/client";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) return null;

  const isAdmin = session.user.role === "ADMIN";

  if (isAdmin) {
    const [stats, { quotations: recentQuotations }] = await Promise.all([
      getAdminStats(),
      getQuotations({ limit: 5 }),
    ]);

    return (
      <div className="space-y-6">
        {/* Page header */}
        <div>
          <h2 className="text-xl font-bold text-white">
            Good {getGreeting()}, {session.user.name.split(" ")[0]} 👋
          </h2>
          <p className="mt-1 text-sm text-zinc-500">
            Here&apos;s what&apos;s happening in your inventory today.
          </p>
        </div>

        {/* Stats grid */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Total Products"
            value={stats.totalProducts}
            subtitle={`${stats.activeProducts} active`}
            icon={<Package className="h-5 w-5" />}
            accent="indigo"
          />
          <StatCard
            title="Inventory Value"
            value={formatINR(stats.totalInventoryValue)}
            subtitle="Current stock valuation"
            icon={<Warehouse className="h-5 w-5" />}
            accent="emerald"
          />
          <StatCard
            title="Pending Orders"
            value={stats.pendingOrders}
            subtitle="Awaiting your action"
            icon={<ShoppingCart className="h-5 w-5" />}
            accent="amber"
          />
          <StatCard
            title="Total Revenue"
            value={formatINR(stats.totalRevenue)}
            subtitle="From fulfilled orders"
            icon={<TrendingUp className="h-5 w-5" />}
            accent="indigo"
          />
        </div>

        {/* Quick actions */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Link
            href="/dashboard/products/new"
            className="group flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.03] p-4 transition hover:bg-white/[0.06] hover:border-indigo-500/30"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600/15 text-indigo-400 transition group-hover:bg-indigo-600/25">
              <Package className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Add Product</p>
              <p className="text-xs text-zinc-500">Create a new inventory item</p>
            </div>
          </Link>
          <Link
            href="/dashboard/orders"
            className="group flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.03] p-4 transition hover:bg-white/[0.06] hover:border-amber-500/30"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-600/15 text-amber-400 transition group-hover:bg-amber-600/25">
              <ShoppingCart className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Review Orders</p>
              <p className="text-xs text-zinc-500">Approve or reject pending orders</p>
            </div>
          </Link>
          <Link
            href="/dashboard/inventory"
            className="group flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.03] p-4 transition hover:bg-white/[0.06] hover:border-emerald-500/30"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600/15 text-emerald-400 transition group-hover:bg-emerald-600/25">
              <Warehouse className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">Manage Inventory</p>
              <p className="text-xs text-zinc-500">Adjust stock levels</p>
            </div>
          </Link>
        </div>

        {/* Recent quotations */}
        <div className="rounded-xl border border-white/[0.06] bg-white/[0.02]">
          <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
            <h3 className="text-sm font-semibold text-white">Recent Quotations</h3>
            <Link
              href="/dashboard/quotations"
              className="text-xs text-indigo-400 hover:text-indigo-300 transition"
            >
              View all →
            </Link>
          </div>
          <div className="divide-y divide-white/[0.04]">
            {recentQuotations.length === 0 ? (
              <div className="py-10 text-center text-sm text-zinc-500">
                No quotations yet
              </div>
            ) : (
              recentQuotations.map((q) => (
                <Link
                  key={q.id}
                  href={`/dashboard/quotations/${q.id}`}
                  className="flex items-center justify-between px-5 py-3.5 transition hover:bg-white/[0.03]"
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/[0.05] text-xs font-semibold text-zinc-400">
                      {q.seller.name.split(" ").map((n: string) => n[0]).join("").slice(0,2).toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-white">
                        {q.seller.name}
                      </p>
                      <p className="text-xs text-zinc-500">
                        {q.items.length} item{q.items.length !== 1 ? "s" : ""} · {formatDateTime(q.createdAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-semibold text-white tabular-nums">
                      {formatINR(parseFloat(q.totalAmount.toString()))}
                    </span>
                    <StatusBadge status={q.status as OrderStatus} />
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── Seller dashboard ─────────────────────────────────────────────────────────
  const [sellerStats, { quotations: myQuotations }] = await Promise.all([
    getSellerStats(session.user.id),
    getQuotations({ limit: 5 }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-white">
          Good {getGreeting()}, {session.user.name.split(" ")[0]} 👋
        </h2>
        <p className="mt-1 text-sm text-zinc-500">
          Manage your quotations and track order status.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          title="Active Orders"
          value={sellerStats.activeOrders}
          subtitle="Pending or approved"
          icon={<ShoppingCart className="h-5 w-5" />}
          accent="indigo"
        />
        <StatCard
          title="Pending Quotations"
          value={sellerStats.pendingQuotations}
          subtitle="Awaiting admin review"
          icon={<Clock className="h-5 w-5" />}
          accent="amber"
        />
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link
          href="/dashboard/quotations/new"
          className="group flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.03] p-4 transition hover:bg-white/[0.06] hover:border-indigo-500/30"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-600/15 text-indigo-400">
            <FileText className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">New Quotation</p>
            <p className="text-xs text-zinc-500">Browse products and place a quotation</p>
          </div>
        </Link>
        <Link
          href="/dashboard/orders"
          className="group flex items-center gap-3 rounded-xl border border-white/[0.06] bg-white/[0.03] p-4 transition hover:bg-white/[0.06] hover:border-emerald-500/30"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-600/15 text-emerald-400">
            <ShoppingCart className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">My Orders</p>
            <p className="text-xs text-zinc-500">Track your order status</p>
          </div>
        </Link>
      </div>

      {/* Recent quotations */}
      <div className="rounded-xl border border-white/[0.06] bg-white/[0.02]">
        <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-4">
          <h3 className="text-sm font-semibold text-white">My Recent Quotations</h3>
          <Link
            href="/dashboard/quotations"
            className="text-xs text-indigo-400 hover:text-indigo-300 transition"
          >
            View all →
          </Link>
        </div>
        <div className="divide-y divide-white/[0.04]">
          {myQuotations.length === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-zinc-500 mb-2">No quotations yet</p>
              <Link
                href="/dashboard/quotations/new"
                className="text-xs text-indigo-400 hover:text-indigo-300"
              >
                Create your first quotation →
              </Link>
            </div>
          ) : (
            myQuotations.map((q) => (
              <Link
                key={q.id}
                href={`/dashboard/quotations/${q.id}`}
                className="flex items-center justify-between px-5 py-3.5 transition hover:bg-white/[0.03]"
              >
                <div>
                  <p className="text-sm font-medium text-white">
                    {q.items.length} item{q.items.length !== 1 ? "s" : ""}
                  </p>
                  <p className="text-xs text-zinc-500">{formatDateTime(q.createdAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-white tabular-nums">
                    {formatINR(parseFloat(q.totalAmount.toString()))}
                  </span>
                  <StatusBadge status={q.status as OrderStatus} />
                </div>
              </Link>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "morning";
  if (hour < 17) return "afternoon";
  return "evening";
}
