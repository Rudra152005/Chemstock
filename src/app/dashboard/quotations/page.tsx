import { Metadata } from "next";
import Link from "next/link";
import { getQuotations } from "@/actions/quotations";
import { auth } from "@/lib/auth";
import { formatINR } from "@/lib/pricing";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { EmptyState } from "@/components/shared/EmptyState";
import { FileText, Plus, Eye } from "lucide-react";
import { OrderStatus } from "@prisma/client";

export const metadata: Metadata = {
  title: "Quotations | ChemStock Pro",
};

interface Props {
  searchParams: Promise<{
    page?: string;
    status?: string;
  }>;
}

export default async function QuotationsPage({ searchParams }: Props) {
  const session = await auth();
  const isAdmin = session?.user?.role === "ADMIN";
  const params = await searchParams;

  const page = parseInt(params.page ?? "1");
  const { quotations, total, totalPages } = await getQuotations({
    page,
    status: params.status,
    limit: 15,
  });

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Quotations</h2>
          <p className="mt-0.5 text-sm text-zinc-500">
            {total} quotation{total !== 1 ? "s" : ""} recorded
          </p>
        </div>
        {!isAdmin && (
          <Link
            href="/dashboard/quotations/new"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 shadow-lg shadow-indigo-600/20"
          >
            <Plus className="h-4 w-4" />
            New Quotation
          </Link>
        )}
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
              href={`/dashboard/quotations${tab.value ? `?status=${tab.value}` : ""}`}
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

      {/* List */}
      {quotations.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No quotations found"
          description={params.status ? `No quotations match status "${params.status}".` : "No quotations created yet."}
          action={
            !isAdmin ? (
              <Link
                href="/dashboard/quotations/new"
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 transition"
              >
                <Plus className="h-4 w-4" />
                Create Quotation
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.02]">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-white/[0.06] text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                <th className="px-5 py-3">Quotation ID</th>
                <th className="px-5 py-3">Date</th>
                {isAdmin && <th className="px-5 py-3">Seller</th>}
                <th className="px-5 py-3">Items</th>
                <th className="px-5 py-3">Total Amount</th>
                <th className="px-5 py-3 text-center">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04] text-zinc-300">
              {quotations.map((q) => (
                <tr key={q.id} className="group hover:bg-white/[0.02] transition">
                  <td className="px-5 py-4 font-mono text-xs text-zinc-400">
                    {q.id.slice(-8).toUpperCase()}
                  </td>
                  <td className="px-5 py-4 text-xs whitespace-nowrap">
                    {formatDate(q.createdAt)}
                  </td>
                  {isAdmin && (
                    <td className="px-5 py-4 font-medium text-white whitespace-nowrap">
                      {q.seller.name}
                    </td>
                  )}
                  <td className="px-5 py-4 text-xs">
                    {q.items.length} item{q.items.length !== 1 ? "s" : ""}
                  </td>
                  <td className="px-5 py-4 font-semibold text-white tabular-nums whitespace-nowrap">
                    {formatINR(parseFloat(q.totalAmount.toString()))}
                  </td>
                  <td className="px-5 py-4 text-center whitespace-nowrap">
                    <StatusBadge status={q.status as OrderStatus} />
                  </td>
                  <td className="px-5 py-4 text-right">
                    <Link
                      href={`/dashboard/quotations/${q.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/[0.08] bg-white/[0.03] px-2.5 py-1.5 text-xs font-semibold text-zinc-300 transition hover:bg-white/[0.06] hover:text-white"
                    >
                      <Eye className="h-3 w-3" />
                      View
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
              href={`/dashboard/quotations?page=${p}${params.status ? `&status=${params.status}` : ""}`}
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
