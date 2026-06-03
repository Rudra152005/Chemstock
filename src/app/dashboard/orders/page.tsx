import { Metadata } from "next";
import Link from "next/link";
import { getOrders } from "@/actions/orders";
import { auth } from "@/lib/auth";
import { formatINR } from "@/lib/pricing";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { EmptyState } from "@/components/shared/EmptyState";
import { ShoppingCart, Eye } from "lucide-react";
import { OrderStatus } from "@prisma/client";

export const metadata: Metadata = {
  title: "Orders | ChemStock Pro",
};

interface Props {
  searchParams: Promise<{
    page?: string;
    status?: string;
  }>;
}

export default async function OrdersPage({ searchParams }: Props) {
  const session = await auth();
  const isAdmin = session?.user?.role === "ADMIN";
  const params = await searchParams;

  const page = parseInt(params.page ?? "1");
  const { orders, total, totalPages } = await getOrders({
    page,
    status: params.status,
    limit: 15,
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-white">Orders</h2>
        <p className="mt-0.5 text-sm text-zinc-500">
          {total} order{total !== 1 ? "s" : ""} recorded
        </p>
      </div>

      {/* Filter status tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {[
          { label: "All", value: "" },
          { label: "Pending", value: "PENDING" },
          { label: "Approved", value: "APPROVED" },
          { label: "Rejected", value: "REJECTED" },
          { label: "Fulfilled", value: "FULFILLED" },
          { label: "Cancelled", value: "CANCELLED" },
        ].map((tab) => {
          const isActive = (params.status ?? "") === tab.value;
          return (
            <Link
              key={tab.label}
              href={`/dashboard/orders${tab.value ? `?status=${tab.value}` : ""}`}
              className={`rounded-full px-3 py-1 text-xs font-medium border transition whitespace-nowrap ${
                isActive
                  ? "bg-indigo-600/20 text-indigo-400 border-indigo-500/30"
                  : "border-white/[0.08] text-zinc-400 hover:text-white"
              }`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      {/* Table */}
      {orders.length === 0 ? (
        <EmptyState
          icon={ShoppingCart}
          title="No orders found"
          description={params.status ? `No orders match status "${params.status}".` : "No orders created yet."}
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.02]">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-white/[0.06] text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                <th className="px-5 py-3">Order ID</th>
                <th className="px-5 py-3">Date</th>
                {isAdmin && <th className="px-5 py-3">Seller</th>}
                <th className="px-5 py-3">Items</th>
                <th className="px-5 py-3">Total Amount</th>
                <th className="px-5 py-3 text-center">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04] text-zinc-300">
              {orders.map((o) => (
                <tr key={o.id} className="group hover:bg-white/[0.02] transition">
                  <td className="px-5 py-4 font-mono text-xs text-zinc-400">
                    {o.id.slice(-8).toUpperCase()}
                  </td>
                  <td className="px-5 py-4 text-xs whitespace-nowrap">
                    {formatDate(o.createdAt)}
                  </td>
                  {isAdmin && (
                    <td className="px-5 py-4 font-medium text-white whitespace-nowrap">
                      {o.seller.name}
                    </td>
                  )}
                  <td className="px-5 py-4 text-xs">
                    {o.items.length} item{o.items.length !== 1 ? "s" : ""}
                  </td>
                  <td className="px-5 py-4 font-semibold text-white tabular-nums whitespace-nowrap">
                    {formatINR(parseFloat(o.totalAmount.toString()))}
                  </td>
                  <td className="px-5 py-4 text-center whitespace-nowrap">
                    <StatusBadge status={o.status as OrderStatus} />
                  </td>
                  <td className="px-5 py-4 text-right">
                    <Link
                      href={`/dashboard/orders/${o.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-xs font-semibold text-zinc-300 transition hover:bg-white/[0.06] hover:text-white"
                    >
                      <Eye className="h-3 w-3" />
                      Details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-1 pt-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={`/dashboard/orders?page=${p}${params.status ? `&status=${params.status}` : ""}`}
              className={`flex h-8 w-8 items-center justify-center rounded-md text-xs font-medium transition ${
                p === page
                  ? "bg-indigo-600 text-white"
                  : "border border-white/[0.08] text-zinc-400 hover:text-white"
              }`}
            >
              {p}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
