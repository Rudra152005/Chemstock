"use client";

import React, { useState, useTransition } from "react";
import { adjustInventory } from "@/actions/products";
import { formatINR, prismaDecimalToNumber } from "@/lib/pricing";
import { getBaseUnitLabel } from "@/lib/units";
import { DataTable, Column } from "@/components/shared/DataTable";
import { Search, Plus, Minus, Loader2, X } from "lucide-react";
import { DimensionType } from "@prisma/client";

interface ProductInventoryData {
  id: string;
  sku: string;
  name: string;
  category: string | null;
  dimensionType: DimensionType;
  inventoryQty: { toString(): string };
  basePricePerUnit: { toString(): string };
  isActive: boolean;
}

interface InventoryTableProps {
  products: ProductInventoryData[];
  categories: string[];
}

export function InventoryTable({ products: initialProducts, categories }: InventoryTableProps) {
  const [products, setProducts] = useState(initialProducts);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [page, setPage] = useState(1);
  const [selectedProduct, setSelectedProduct] = useState<ProductInventoryData | null>(null);
  const [adjustQty, setAdjustQty] = useState("");
  const [adjustType, setAdjustType] = useState<"ADD" | "DEDUCT">("ADD");
  const [reason, setReason] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  // Filter products
  const filteredProducts = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      (p.category?.toLowerCase() || "").includes(search.toLowerCase());
    const matchesCategory = !categoryFilter || p.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const limit = 15;
  const total = filteredProducts.length;
  const totalPages = Math.ceil(total / limit);
  const paginatedProducts = filteredProducts.slice((page - 1) * limit, page * limit);

  const handleAdjust = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setError(null);

    const qtyNum = parseFloat(adjustQty);
    if (isNaN(qtyNum) || qtyNum <= 0) {
      setError("Please enter a valid positive number");
      return;
    }

    const deltaValue = adjustType === "ADD" ? qtyNum : -qtyNum;
    const deltaStr = deltaValue.toString();

    startTransition(async () => {
      const res = await adjustInventory(selectedProduct.id, deltaStr);
      if (!res.success) {
        setError(res.error ?? "Failed to adjust inventory");
      } else {
        // Success: update local state
        setProducts((prev) =>
          prev.map((p) => {
            if (p.id === selectedProduct.id) {
              const prevQty = parseFloat(p.inventoryQty.toString());
              const newQty = Math.max(0, prevQty + deltaValue);
              return { ...p, inventoryQty: { toString: () => newQty.toFixed(8) } };
            }
            return p;
          })
        );
        setSelectedProduct(null);
        setAdjustQty("");
        setReason("");
      }
    });
  };

  const columns: Column<ProductInventoryData>[] = [
    {
      key: "sku",
      header: "SKU",
      cell: (row) => <span className="font-mono text-zinc-400 font-medium">{row.sku}</span>,
    },
    {
      key: "name",
      header: "Product Name",
      cell: (row) => (
        <div>
          <p className="font-medium text-white text-sm">{row.name}</p>
          {row.category && <p className="text-xs text-zinc-500 mt-0.5">{row.category}</p>}
        </div>
      ),
    },
    {
      key: "stock",
      header: "Stock Level",
      cell: (row) => {
        const qty = prismaDecimalToNumber(row.inventoryQty);
        const baseUnit = getBaseUnitLabel(row.dimensionType);
        return (
          <span className="font-semibold text-white tabular-nums">
            {qty.toLocaleString("en-IN")} {baseUnit}
          </span>
        );
      },
    },
    {
      key: "price",
      header: "Base Price",
      cell: (row) => {
        const price = prismaDecimalToNumber(row.basePricePerUnit);
        const baseUnit = getBaseUnitLabel(row.dimensionType);
        return (
          <span className="tabular-nums text-zinc-400">
            {formatINR(price)}/{baseUnit}
          </span>
        );
      },
    },
    {
      key: "value",
      header: "Inventory Value",
      cell: (row) => {
        const qty = prismaDecimalToNumber(row.inventoryQty);
        const price = prismaDecimalToNumber(row.basePricePerUnit);
        return (
          <span className="font-semibold text-indigo-300 tabular-nums">
            {formatINR(qty * price)}
          </span>
        );
      },
    },
    {
      key: "actions",
      header: "",
      headerClassName: "text-right",
      className: "text-right",
      cell: (row) => (
        <button
          onClick={() => {
            setSelectedProduct(row);
            setError(null);
            setAdjustType("ADD");
          }}
          className="rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-1.5 text-xs font-semibold text-zinc-300 transition hover:bg-white/[0.08] hover:text-white"
        >
          Adjust Stock
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Search & filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-48 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search SKU or name..."
            className="w-full rounded-lg border border-white/[0.08] bg-white/[0.03] pl-9 pr-4 py-2 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30 transition"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => {
              setCategoryFilter("");
              setPage(1);
            }}
            className={`rounded-full px-3 py-1 text-xs font-medium border transition ${
              !categoryFilter
                ? "bg-indigo-600/20 text-indigo-400 border-indigo-500/30"
                : "border-white/[0.08] text-zinc-400 hover:text-white"
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setCategoryFilter(cat);
                setPage(1);
              }}
              className={`rounded-full px-3 py-1 text-xs font-medium border transition ${
                categoryFilter === cat
                  ? "bg-indigo-600/20 text-indigo-400 border-indigo-500/30"
                  : "border-white/[0.08] text-zinc-400 hover:text-white"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Main Table */}
      <DataTable
        columns={columns}
        data={paginatedProducts}
        keyExtractor={(row) => row.id}
        total={total}
        page={page}
        totalPages={totalPages}
        onPageChange={setPage}
      />

      {/* Adjust Dialog (Overlay) */}
      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="relative w-full max-w-md rounded-2xl border border-white/[0.08] bg-zinc-950 p-6 shadow-2xl">
            <button
              onClick={() => setSelectedProduct(null)}
              className="absolute right-4 top-4 text-zinc-500 hover:text-zinc-300 transition"
            >
              <X className="h-4 w-4" />
            </button>

            <h3 className="text-lg font-bold text-white mb-1">Adjust Inventory</h3>
            <p className="text-xs text-zinc-500 mb-4 font-mono">{selectedProduct.sku} · {selectedProduct.name}</p>

            {error && (
              <div className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-400">
                {error}
              </div>
            )}

            <form onSubmit={handleAdjust} className="space-y-4">
              {/* Current stock status */}
              <div className="rounded-lg bg-white/[0.02] p-3 text-xs text-zinc-400 border border-white/[0.04]">
                Current Stock Level:{" "}
                <span className="font-semibold text-white">
                  {prismaDecimalToNumber(selectedProduct.inventoryQty).toLocaleString("en-IN")}{" "}
                  {getBaseUnitLabel(selectedProduct.dimensionType)}
                </span>
              </div>

              {/* Action type tabs */}
              <div className="grid grid-cols-2 gap-2 rounded-lg bg-white/[0.03] p-1 border border-white/[0.04]">
                <button
                  type="button"
                  onClick={() => setAdjustType("ADD")}
                  className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition ${
                    adjustType === "ADD"
                      ? "bg-indigo-600 text-white shadow"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <Plus className="h-3 w-3" />
                  Add Stock
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustType("DEDUCT")}
                  className={`flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-semibold transition ${
                    adjustType === "DEDUCT"
                      ? "bg-rose-600 text-white shadow"
                      : "text-zinc-400 hover:text-white"
                  }`}
                >
                  <Minus className="h-3 w-3" />
                  Deduct Stock
                </button>
              </div>

              {/* Adjustment amount */}
              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-400">
                  Adjustment Quantity (in {getBaseUnitLabel(selectedProduct.dimensionType)})
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 100"
                  value={adjustQty}
                  onChange={(e) => setAdjustQty(e.target.value)}
                  className="w-full rounded-lg border border-white/[0.08] bg-white/[0.04] px-3.5 py-2 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30 transition"
                />
              </div>

              {/* Reason / Notes */}
              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-400">Reason (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Received new shipment, stock reconciliation"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full rounded-lg border border-white/[0.08] bg-white/[0.04] px-3.5 py-2 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30 transition"
                />
              </div>

              {/* Buttons */}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedProduct(null)}
                  className="rounded-lg border border-white/[0.08] bg-white/[0.02] px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-white transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className={`flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold text-white shadow-lg transition ${
                    adjustType === "ADD"
                      ? "bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/10"
                      : "bg-rose-600 hover:bg-rose-500 shadow-rose-600/10"
                  } disabled:opacity-60`}
                >
                  {isPending && <Loader2 className="h-3 w-3 animate-spin" />}
                  Confirm
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
