import { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getOrder } from "@/actions/orders";
import { auth } from "@/lib/auth";
import { formatINR, prismaDecimalToNumber } from "@/lib/pricing";
import { getBaseUnitLabel } from "@/lib/units";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { OrderActions } from "@/components/orders/OrderActions";
import { ArrowLeft, User, Calendar, FileText, ShoppingBag, Clock } from "lucide-react";
import Link from "next/link";
import { OrderStatus } from "@prisma/client";

export const metadata: Metadata = {
  title: "Order Details | ChemStock Pro",
};

interface Props {
  params: Promise<{ id: string }>;
}

export default async function OrderDetailPage({ params }: Props) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const order = await getOrder(id);
  if (!order) {
    notFound();
  }

  const totalAmount = prismaDecimalToNumber(order.totalAmount);
  const isAdmin = session.user.role === "ADMIN";

  return (
    <div className="space-y-6">
      {/* Back link */}
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard/orders"
          className="flex items-center gap-1.5 text-sm text-zinc-500 hover:text-white transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Orders
        </Link>
        <span className="text-zinc-700">/</span>
        <span className="text-sm text-zinc-300 font-mono">
          {order.id.slice(-8).toUpperCase()}
        </span>
      </div>

      {/* Header section */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-white/[0.06] pb-5">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-xl font-bold text-white">Order</h2>
            <StatusBadge status={order.status as OrderStatus} />
          </div>
          <p className="mt-1 text-xs font-mono text-zinc-500">ID: {order.id}</p>
        </div>

        {/* Link back to original quotation */}
        <Link
          href={`/dashboard/quotations/${order.quotationId}`}
          className="inline-flex items-center gap-2 rounded-lg border border-white/[0.08] bg-white/[0.03] px-4 py-2 text-sm font-semibold text-zinc-300 hover:bg-white/[0.06] hover:text-white transition"
        >
          <FileText className="h-4 w-4" />
          View Quotation
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left Side: Order info + status controls (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Metadata cards grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 flex items-start gap-3">
              <User className="h-5 w-5 text-zinc-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-medium">Seller Info</p>
                <p className="text-sm font-semibold text-white mt-0.5">{order.seller.name}</p>
                <p className="text-xs text-zinc-500 mt-0.5">{order.seller.email}</p>
              </div>
            </div>

            <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 flex items-start gap-3">
              <Calendar className="h-5 w-5 text-zinc-500 shrink-0 mt-0.5" />
              <div>
                <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-medium">Date Placed</p>
                <p className="text-sm font-semibold text-white mt-0.5">{formatDate(order.createdAt)}</p>
                <p className="text-xs text-zinc-500 mt-0.5">Status: {order.status}</p>
              </div>
            </div>

            {order.notes && (
              <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 flex items-start gap-3 sm:col-span-2">
                <FileText className="h-5 w-5 text-zinc-500 shrink-0 mt-0.5" />
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-medium">Order Notes / Instructions</p>
                  <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{order.notes}</p>
                </div>
              </div>
            )}
          </div>

          {/* Items list */}
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] overflow-hidden">
            <div className="border-b border-white/[0.06] px-5 py-3">
              <h3 className="text-sm font-semibold text-white">Order Line Items</h3>
            </div>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.06] bg-white/[0.01] text-xs font-semibold text-zinc-500 uppercase tracking-wider">
                  <th className="px-5 py-3">SKU</th>
                  <th className="px-5 py-3">Product Name</th>
                  <th className="px-5 py-3 text-right">Requested Qty</th>
                  <th className="px-5 py-3 text-right">Base Qty</th>
                  <th className="px-5 py-3 text-right">Unit Price</th>
                  <th className="px-5 py-3 text-right">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.04] text-zinc-300">
                {order.items.map((item) => {
                  const reqQty = prismaDecimalToNumber(item.requestedQty);
                  const baseQty = prismaDecimalToNumber(item.baseQty);
                  const unitPrice = prismaDecimalToNumber(item.unitPrice);
                  const lineTotal = prismaDecimalToNumber(item.lineTotal);
                  const baseUnit = getBaseUnitLabel(item.product.dimensionType);

                  return (
                    <tr key={item.id} className="hover:bg-white/[0.01] transition">
                      <td className="px-5 py-3 font-mono text-xs text-zinc-400">
                        {item.product.sku}
                      </td>
                      <td className="px-5 py-3">
                        <p className="font-medium text-white">{item.product.name}</p>
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums whitespace-nowrap">
                        {reqQty.toLocaleString("en-IN")} {item.requestedUnit}
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums text-zinc-500 whitespace-nowrap">
                        {baseQty.toLocaleString("en-IN")} {baseUnit}
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums text-zinc-400 whitespace-nowrap">
                        {formatINR(unitPrice)}/{baseUnit}
                      </td>
                      <td className="px-5 py-3 text-right font-semibold text-white tabular-nums whitespace-nowrap">
                        {formatINR(lineTotal)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Total Summary */}
            <div className="bg-white/[0.01] border-t border-white/[0.06] p-5 flex flex-col items-end">
              <div className="w-full sm:w-64 space-y-1.5 text-sm">
                <div className="flex items-center justify-between text-zinc-500">
                  <span>Items Total</span>
                  <span className="font-semibold text-zinc-400">{order.items.length} items</span>
                </div>
                <div className="border-t border-white/[0.04] my-2" />
                <div className="flex items-center justify-between text-white font-bold text-base">
                  <span>Grand Total</span>
                  <span className="text-indigo-300 tabular-nums">{formatINR(totalAmount)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Status Timeline + Admin Controls (1 col) */}
        <div className="space-y-6">
          {/* Admin Controls */}
          {isAdmin && (
            <OrderActions orderId={order.id} currentStatus={order.status as OrderStatus} />
          )}

          {/* Timeline / Progress tracker */}
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-5 space-y-4">
            <h3 className="text-sm font-semibold text-white">Order Timeline</h3>
            <div className="space-y-4 relative before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-white/[0.06]">
              {/* Placed */}
              <div className="flex gap-3 text-xs relative pl-6">
                <div className="absolute left-[5px] top-1.5 h-2 w-2 rounded-full bg-indigo-500 shadow shadow-indigo-500/50" />
                <div>
                  <p className="font-semibold text-white">Order Placed</p>
                  <p className="text-[10px] text-zinc-500">{formatDate(order.createdAt)}</p>
                </div>
              </div>

              {/* Approved / Rejected */}
              {(order.approvedAt || order.rejectedAt || order.status === "REJECTED") && (
                <div className="flex gap-3 text-xs relative pl-6">
                  <div
                    className={`absolute left-[5px] top-1.5 h-2 w-2 rounded-full ${
                      order.status === "REJECTED" ? "bg-rose-500 shadow shadow-rose-500/50" : "bg-emerald-500 shadow shadow-emerald-500/50"
                    }`}
                  />
                  <div>
                    <p className="font-semibold text-white">
                      {order.status === "REJECTED" ? "Order Rejected" : "Order Approved"}
                    </p>
                    <p className="text-[10px] text-zinc-500">
                      {formatDate(order.approvedAt || order.rejectedAt || new Date())}
                    </p>
                  </div>
                </div>
              )}

              {/* Fulfilled */}
              {(order.fulfilledAt || order.status === "FULFILLED") && (
                <div className="flex gap-3 text-xs relative pl-6">
                  <div className="absolute left-[5px] top-1.5 h-2 w-2 rounded-full bg-emerald-500 shadow shadow-emerald-500/50" />
                  <div>
                    <p className="font-semibold text-white">Order Fulfilled</p>
                    <p className="text-[10px] text-zinc-500">{formatDate(order.fulfilledAt || new Date())}</p>
                  </div>
                </div>
              )}

              {/* Cancelled */}
              {order.status === "CANCELLED" && (
                <div className="flex gap-3 text-xs relative pl-6">
                  <div className="absolute left-[5px] top-1.5 h-2 w-2 rounded-full bg-zinc-500" />
                  <div>
                    <p className="font-semibold text-white">Order Cancelled</p>
                    <p className="text-[10px] text-zinc-500">{formatDate(order.updatedAt)}</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
