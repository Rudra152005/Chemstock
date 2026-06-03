import { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getQuotation } from "@/actions/quotations";
import { auth } from "@/lib/auth";
import { formatINR, prismaDecimalToNumber } from "@/lib/pricing";
import { getBaseUnitLabel } from "@/lib/units";
import { formatDate } from "@/lib/utils";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ConvertToOrderButton } from "@/components/quotations/ConvertToOrderButton";
import { ArrowLeft, User, Calendar, FileText, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { OrderStatus } from "@prisma/client";

export const metadata: Metadata = {
  title: "Quotation Details | ChemStock Pro",
};

interface Props {
  params: Promise<{ id: string }>;
}

export default async function QuotationDetailPage({ params }: Props) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user) {
    redirect("/login");
  }

  const quotation = await getQuotation(id);
  if (!quotation) {
    notFound();
  }

  const totalAmount = prismaDecimalToNumber(quotation.totalAmount);

  return (
    <div className="space-y-6">
      {/* Back button */}
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard/quotations"
          className="flex items-center gap-1.5 text-sm text-zinc-500 hover:text-white transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Quotations
        </Link>
        <span className="text-zinc-700">/</span>
        <span className="text-sm text-zinc-300 font-mono">
          {quotation.id.slice(-8).toUpperCase()}
        </span>
      </div>

      {/* Main header block */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-white/[0.06] pb-5">
        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h2 className="text-xl font-bold text-white">Quotation</h2>
            <StatusBadge status={quotation.status as OrderStatus} />
          </div>
          <p className="mt-1 text-xs font-mono text-zinc-500">ID: {quotation.id}</p>
        </div>

        {/* Action Button: Convert to Order if no order associated yet */}
        {!quotation.order && (
          <ConvertToOrderButton quotationId={quotation.id} />
        )}

        {quotation.order && (
          <Link
            href={`/dashboard/orders/${quotation.order.id}`}
            className="inline-flex items-center gap-2 rounded-lg border border-indigo-500/20 bg-indigo-500/10 px-4 py-2 text-sm font-semibold text-indigo-400 hover:bg-indigo-500/20 transition"
          >
            <ShoppingBag className="h-4 w-4" />
            View Order
          </Link>
        )}
      </div>

      {/* Metadata layout */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 flex items-start gap-3">
          <User className="h-5 w-5 text-zinc-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-medium">Seller Info</p>
            <p className="text-sm font-semibold text-white mt-0.5">{quotation.seller.name}</p>
            <p className="text-xs text-zinc-500 mt-0.5">{quotation.seller.email}</p>
          </div>
        </div>

        <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 flex items-start gap-3">
          <Calendar className="h-5 w-5 text-zinc-500 shrink-0 mt-0.5" />
          <div>
            <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-medium">Date Created</p>
            <p className="text-sm font-semibold text-white mt-0.5">{formatDate(quotation.createdAt)}</p>
            <p className="text-xs text-zinc-500 mt-0.5">Status: {quotation.status}</p>
          </div>
        </div>

        {quotation.notes && (
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 flex items-start gap-3 sm:col-span-2 lg:col-span-1">
            <FileText className="h-5 w-5 text-zinc-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-[10px] uppercase tracking-wider text-zinc-500 font-medium">Notes / Instructions</p>
              <p className="text-xs text-zinc-400 mt-1 leading-relaxed">{quotation.notes}</p>
            </div>
          </div>
        )}
      </div>

      {/* Items list */}
      <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] overflow-hidden">
        <div className="border-b border-white/[0.06] px-5 py-3">
          <h3 className="text-sm font-semibold text-white">Quotation Line Items</h3>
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
            {quotation.items.map((item) => {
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
              <span className="font-semibold text-zinc-400">{quotation.items.length} items</span>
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
  );
}
