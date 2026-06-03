"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createQuotation } from "@/actions/quotations";
import { formatINR } from "@/lib/pricing";
import { getUnitsForDimension, toBaseUnit, getBaseUnitLabel } from "@/lib/units";
import { DimensionType } from "@prisma/client";
import { Search, Plus, Trash2, FileText, Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";

interface BuilderProduct {
  id: string;
  sku: string;
  name: string;
  category: string | null;
  dimensionType: DimensionType;
  basePricePerUnit: { toString(): string };
  inventoryQty: { toString(): string };
  imageUrl?: string | null;
}

interface QuotationBuilderProps {
  products: BuilderProduct[];
}

interface CartItem {
  product: BuilderProduct;
  requestedUnit: string;
  requestedQty: string; // Keep as string for input control
  baseQty: number;
  unitPrice: number;
  lineTotal: number;
}

export function QuotationBuilder({ products }: QuotationBuilderProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<CartItem[]>([]);
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);

  // Filter products for selector
  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      (p.category?.toLowerCase() || "").includes(search.toLowerCase())
  );

  const handleAddItem = (product: BuilderProduct) => {
    // Avoid duplicates
    if (items.some((item) => item.product.id === product.id)) return;

    const defaultUnit = getBaseUnitLabel(product.dimensionType);
    const unitPrice = parseFloat(product.basePricePerUnit.toString());

    const newItem: CartItem = {
      product,
      requestedUnit: defaultUnit,
      requestedQty: "1",
      baseQty: 1,
      unitPrice,
      lineTotal: unitPrice,
    };

    setItems((prev) => [...prev, newItem]);
  };

  const handleRemoveItem = (productId: string) => {
    setItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleUpdateItem = (
    productId: string,
    updates: Partial<Pick<CartItem, "requestedUnit" | "requestedQty">>
  ) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.product.id !== productId) return item;

        const updated = { ...item, ...updates };
        const qtyNum = parseFloat(updated.requestedQty) || 0;
        const baseQty = toBaseUnit(qtyNum, updated.requestedUnit as any);
        const unitPrice = parseFloat(item.product.basePricePerUnit.toString());
        const lineTotal = baseQty * unitPrice;

        return {
          ...updated,
          baseQty,
          unitPrice,
          lineTotal,
        };
      })
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (items.length === 0) {
      setError("Please add at least one product to the quotation.");
      return;
    }

    // Validate quantities
    for (const item of items) {
      const qtyNum = parseFloat(item.requestedQty);
      if (isNaN(qtyNum) || qtyNum <= 0) {
        setError(`Please enter a valid quantity for ${item.product.name}`);
        return;
      }
    }

    const payload = {
      notes,
      items: items.map((item) => ({
        productId: item.product.id,
        requestedUnit: item.requestedUnit,
        requestedQty: item.requestedQty,
      })),
    };

    startTransition(async () => {
      const res = await createQuotation(payload);
      if (!res.success) {
        setError(res.error ?? "Failed to create quotation");
      } else {
        router.push(`/dashboard/quotations/${res.data?.id}`);
        router.refresh();
      }
    });
  };

  const grandTotal = items.reduce((sum, item) => sum + item.lineTotal, 0);

  return (
    <div className="space-y-6">
      {/* Breadcrumbs */}
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard/quotations"
          className="flex items-center gap-1.5 text-sm text-zinc-500 hover:text-white transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Quotations
        </Link>
      </div>

      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Quotation Builder</h2>
          <p className="mt-0.5 text-sm text-zinc-500">
            Create a custom pricing quotation for lab reagents or equipment.
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-400">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Side: Product Picker (5 cols) */}
        <div className="lg:col-span-5 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 space-y-4">
          <h3 className="text-sm font-semibold text-white">Select Products</h3>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by SKU or name..."
              className="w-full rounded-lg border border-white/[0.08] bg-white/[0.03] pl-9 pr-4 py-2 text-xs text-white placeholder:text-zinc-600 outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30 transition"
            />
          </div>

          <div className="divide-y divide-white/[0.04] max-h-[500px] overflow-y-auto pr-1">
            {filteredProducts.length === 0 ? (
              <p className="py-6 text-center text-xs text-zinc-600">No products found</p>
            ) : (
              filteredProducts.map((p) => {
                const inCart = items.some((item) => item.product.id === p.id);
                const stock = parseFloat(p.inventoryQty.toString());
                const baseUnit = getBaseUnitLabel(p.dimensionType);

                return (
                  <div key={p.id} className="flex items-center justify-between py-2.5">
                    <div className="min-w-0 pr-3">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-zinc-500">{p.sku}</span>
                        {p.category && (
                          <span className="text-[9px] px-1.5 py-0.5 rounded bg-white/[0.04] border border-white/[0.06] text-zinc-500">
                            {p.category}
                          </span>
                        )}
                      </div>
                      <h4 className="text-xs font-semibold text-white truncate mt-1">{p.name}</h4>
                      <p className="text-[10px] text-zinc-600 mt-0.5">
                        Stock: {stock.toLocaleString("en-IN")} {baseUnit} · ₹
                        {parseFloat(p.basePricePerUnit.toString())}/{baseUnit}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={inCart}
                      onClick={() => handleAddItem(p)}
                      className={`flex h-7 w-7 items-center justify-center rounded-lg border transition ${
                        inCart
                          ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400 cursor-default"
                          : "border-white/[0.08] bg-white/[0.03] text-zinc-300 hover:bg-white/[0.08] hover:text-white"
                      }`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Side: Cart / Quotation details (7 cols) */}
        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-6">
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 space-y-4">
            <h3 className="text-sm font-semibold text-white">Quotation Items</h3>

            {items.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/[0.06] py-16 text-center">
                <FileText className="mx-auto h-8 w-8 text-zinc-700 mb-2" />
                <p className="text-xs text-zinc-500">No products added yet.</p>
                <p className="text-[10px] text-zinc-600 mt-1">Select products from the list on the left.</p>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.04] space-y-4">
                {items.map((item) => {
                  const availableUnits = getUnitsForDimension(item.product.dimensionType);
                  const baseUnit = getBaseUnitLabel(item.product.dimensionType);
                  const basePrice = parseFloat(item.product.basePricePerUnit.toString());

                  return (
                    <div key={item.product.id} className="pt-4 first:pt-0 space-y-3">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <span className="font-mono text-[10px] text-zinc-500">{item.product.sku}</span>
                          <h4 className="text-xs font-semibold text-white leading-tight">{item.product.name}</h4>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.product.id)}
                          className="text-zinc-600 hover:text-rose-400 transition"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                        {/* Quantity */}
                        <div className="space-y-1">
                          <label className="text-[10px] text-zinc-500 font-medium">Quantity</label>
                          <input
                            type="text"
                            required
                            value={item.requestedQty}
                            onChange={(e) =>
                              handleUpdateItem(item.product.id, { requestedQty: e.target.value })
                            }
                            className="w-full rounded-lg border border-white/[0.08] bg-white/[0.04] px-2.5 py-1.5 text-xs text-white placeholder:text-zinc-600 outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30 transition"
                          />
                        </div>

                        {/* Unit Selection */}
                        <div className="space-y-1">
                          <label className="text-[10px] text-zinc-500 font-medium">Unit</label>
                          <select
                            value={item.requestedUnit}
                            onChange={(e) =>
                              handleUpdateItem(item.product.id, { requestedUnit: e.target.value })
                            }
                            className="w-full rounded-lg border border-white/[0.08] bg-white/[0.04] px-2 py-1.5 text-xs text-white outline-none transition focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30 [&>option]:bg-zinc-950"
                          >
                            {availableUnits.map((u) => (
                              <option key={u.value} value={u.value}>
                                {u.label} ({u.shortLabel})
                              </option>
                            ))}
                          </select>
                        </div>

                        {/* Line Math Summary */}
                        <div className="text-right pb-1.5">
                          <p className="text-[9px] text-zinc-500">
                            {item.baseQty.toLocaleString("en-IN")} {baseUnit} @ ₹{basePrice}/{baseUnit}
                          </p>
                          <p className="text-xs font-semibold text-white tabular-nums mt-0.5">
                            {formatINR(item.lineTotal)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Notes & Placement */}
          {items.length > 0 && (
            <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-400">Additional Notes / Special Instructions</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Delivery terms, packaging requirements, priority order info..."
                  rows={3}
                  className="w-full rounded-lg border border-white/[0.08] bg-white/[0.04] px-3.5 py-2 text-xs text-white placeholder:text-zinc-600 outline-none transition focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30 resize-none"
                />
              </div>

              <div className="border-t border-white/[0.06] pt-4 flex items-center justify-between">
                <div>
                  <p className="text-xs text-zinc-500">Grand Total</p>
                  <p className="text-lg font-bold text-indigo-300 tabular-nums">
                    {formatINR(grandTotal)}
                  </p>
                </div>
                <button
                  type="submit"
                  disabled={isPending}
                  className="flex items-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500 active:bg-indigo-700 disabled:opacity-60 shadow-lg shadow-indigo-600/20"
                >
                  {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                  Place Quotation
                </button>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
