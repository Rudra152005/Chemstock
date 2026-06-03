"use client";

import { useTransition, useState } from "react";
import { useRouter } from "next/navigation";
import { createProduct, updateProduct } from "@/actions/products";
import { DimensionType } from "@prisma/client";
import { Loader2, ArrowLeft } from "lucide-react";
import Link from "next/link";

interface ProductFormProps {
  initialValues?: {
    id: string;
    sku: string;
    name: string;
    description?: string | null;
    category?: string | null;
    imageUrl?: string | null;
    dimensionType: DimensionType;
    inventoryQty: string;
    basePricePerUnit: string;
    isActive: boolean;
  };
}

export function ProductForm({ initialValues }: ProductFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const [dimensionType, setDimensionType] = useState<DimensionType>(
    initialValues?.dimensionType ?? "WEIGHT"
  );

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const formData = new FormData(e.currentTarget);
    if (initialValues?.id) {
      formData.append("id", initialValues.id);
    }

    startTransition(async () => {
      const res = initialValues?.id
        ? await updateProduct(formData)
        : await createProduct(formData);

      if (!res.success) {
        setError(res.error ?? "An error occurred");
        if (res.fieldErrors) {
          setFieldErrors(res.fieldErrors);
        }
      } else {
        router.push(
          initialValues?.id
            ? `/dashboard/products/${initialValues.id}`
            : "/dashboard/products"
        );
        router.refresh();
      }
    });
  };

  const getBaseUnit = (dim: DimensionType) => {
    if (dim === "WEIGHT") return "grams (g)";
    if (dim === "VOLUME") return "milliliters (mL)";
    return "units";
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href={initialValues?.id ? `/dashboard/products/${initialValues.id}` : "/dashboard/products"}
          className="flex items-center gap-1.5 text-sm text-zinc-500 hover:text-white transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Cancel
        </Link>
      </div>

      <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-6 sm:p-8">
        <h2 className="text-xl font-bold text-white mb-6">
          {initialValues ? "Edit Product" : "Add New Product"}
        </h2>

        {error && (
          <div className="mb-6 rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-400">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
            {/* SKU */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-400">SKU</label>
              <input
                type="text"
                name="sku"
                defaultValue={initialValues?.sku}
                placeholder="e.g. CHM-001"
                required
                className="w-full rounded-lg border border-white/[0.08] bg-white/[0.04] px-3.5 py-2 text-sm text-white placeholder:text-zinc-600 outline-none transition focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30"
              />
              {fieldErrors.sku && (
                <p className="text-xs text-rose-400 mt-1">{fieldErrors.sku[0]}</p>
              )}
            </div>

            {/* Dimension Type */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-400">Dimension Type</label>
              <select
                name="dimensionType"
                value={dimensionType}
                onChange={(e) => setDimensionType(e.target.value as DimensionType)}
                className="w-full rounded-lg border border-white/[0.08] bg-white/[0.04] px-3.5 py-2 text-sm text-white outline-none transition focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30 [&>option]:bg-zinc-950"
              >
                <option value="WEIGHT">Weight (g, kg)</option>
                <option value="VOLUME">Volume (mL, L)</option>
                <option value="COUNT">Count (unit)</option>
              </select>
              {fieldErrors.dimensionType && (
                <p className="text-xs text-rose-400 mt-1">{fieldErrors.dimensionType[0]}</p>
              )}
            </div>

            {/* Name */}
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-medium text-zinc-400">Product Name</label>
              <input
                type="text"
                name="name"
                defaultValue={initialValues?.name}
                placeholder="e.g. Sodium Chloride"
                required
                className="w-full rounded-lg border border-white/[0.08] bg-white/[0.04] px-3.5 py-2 text-sm text-white placeholder:text-zinc-600 outline-none transition focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30"
              />
              {fieldErrors.name && (
                <p className="text-xs text-rose-400 mt-1">{fieldErrors.name[0]}</p>
              )}
            </div>

            {/* Category */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-400">Category</label>
              <input
                type="text"
                name="category"
                defaultValue={initialValues?.category ?? ""}
                placeholder="e.g. Reagents, Solvents"
                className="w-full rounded-lg border border-white/[0.08] bg-white/[0.04] px-3.5 py-2 text-sm text-white placeholder:text-zinc-600 outline-none transition focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30"
              />
              {fieldErrors.category && (
                <p className="text-xs text-rose-400 mt-1">{fieldErrors.category[0]}</p>
              )}
            </div>

            {/* Image URL */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-400">Image URL</label>
              <input
                type="text"
                name="imageUrl"
                defaultValue={initialValues?.imageUrl ?? ""}
                placeholder="https://images.unsplash.com/..."
                className="w-full rounded-lg border border-white/[0.08] bg-white/[0.04] px-3.5 py-2 text-sm text-white placeholder:text-zinc-600 outline-none transition focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30"
              />
              {fieldErrors.imageUrl && (
                <p className="text-xs text-rose-400 mt-1">{fieldErrors.imageUrl[0]}</p>
              )}
            </div>

            {/* Inventory Quantity */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-400">
                Initial Stock (in {getBaseUnit(dimensionType)})
              </label>
              <input
                type="text"
                name="inventoryQty"
                defaultValue={initialValues?.inventoryQty}
                placeholder="e.g. 50000"
                required
                className="w-full rounded-lg border border-white/[0.08] bg-white/[0.04] px-3.5 py-2 text-sm text-white placeholder:text-zinc-600 outline-none transition focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30"
              />
              {fieldErrors.inventoryQty && (
                <p className="text-xs text-rose-400 mt-1">{fieldErrors.inventoryQty[0]}</p>
              )}
            </div>

            {/* Base Price per Base Unit */}
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-zinc-400">
                Base Price per unit (INR ₹ per 1 {getBaseUnit(dimensionType).split(" ")[0]})
              </label>
              <input
                type="text"
                name="basePricePerUnit"
                defaultValue={initialValues?.basePricePerUnit}
                placeholder="e.g. 0.005"
                required
                className="w-full rounded-lg border border-white/[0.08] bg-white/[0.04] px-3.5 py-2 text-sm text-white placeholder:text-zinc-600 outline-none transition focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30"
              />
              {fieldErrors.basePricePerUnit && (
                <p className="text-xs text-rose-400 mt-1">{fieldErrors.basePricePerUnit[0]}</p>
              )}
            </div>

            {/* Description */}
            <div className="sm:col-span-2 space-y-1.5">
              <label className="text-xs font-medium text-zinc-400">Description</label>
              <textarea
                name="description"
                defaultValue={initialValues?.description ?? ""}
                placeholder="Enter chemical description, safety warnings, purity..."
                rows={4}
                className="w-full rounded-lg border border-white/[0.08] bg-white/[0.04] px-3.5 py-2 text-sm text-white placeholder:text-zinc-600 outline-none transition focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30 resize-none"
              />
              {fieldErrors.description && (
                <p className="text-xs text-rose-400 mt-1">{fieldErrors.description[0]}</p>
              )}
            </div>

            {/* Active Switch */}
            <div className="flex items-center gap-3 sm:col-span-2">
              <input
                type="checkbox"
                name="isActive"
                id="isActive"
                value="true"
                defaultChecked={initialValues?.isActive ?? true}
                className="h-4 w-4 rounded border-white/[0.08] bg-white/[0.04] text-indigo-600 focus:ring-indigo-500/30 focus:ring-offset-zinc-900 focus:ring-2"
              />
              <label htmlFor="isActive" className="text-sm font-medium text-zinc-300">
                Product is active (visible to sellers for quotation building)
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-white/[0.06]">
            <Link
              href={initialValues?.id ? `/dashboard/products/${initialValues.id}` : "/dashboard/products"}
              className="rounded-lg border border-white/[0.08] bg-white/[0.02] px-4 py-2 text-sm font-semibold text-zinc-400 hover:text-white transition"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isPending}
              className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 active:bg-indigo-700 disabled:opacity-60 shadow-lg shadow-indigo-600/20"
            >
              {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
              {initialValues ? "Save Changes" : "Create Product"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
