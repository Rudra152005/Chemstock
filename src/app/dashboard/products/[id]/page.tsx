import { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getProduct } from "@/actions/products";
import { formatINR, prismaDecimalToNumber } from "@/lib/pricing";
import { getBaseUnitLabel, getUnitsForDimension, fromBaseUnit } from "@/lib/units";
import { formatDate, formatDateTime } from "@/lib/utils";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { ProductActions } from "@/components/products/ProductActions";
import {
  Package,
  ArrowLeft,
  Tag,
  Layers,
  Calendar,
  DollarSign,
  Warehouse,
} from "lucide-react";
import Link from "next/link";
import { DimensionType, OrderStatus } from "@prisma/client";

export const metadata: Metadata = { title: "Product Detail" };

const DIMENSION_LABELS: Record<DimensionType, string> = {
  WEIGHT: "Weight",
  VOLUME: "Volume",
  COUNT: "Count",
};

interface Props {
  params: Promise<{ id: string }>;
}

export default async function ProductDetailPage({ params }: Props) {
  const { id } = await params;
  const session = await auth();
  const isAdmin = session?.user?.role === "ADMIN";

  const product = await getProduct(id);
  if (!product) notFound();

  const qty = prismaDecimalToNumber(product.inventoryQty);
  const price = prismaDecimalToNumber(product.basePricePerUnit);
  const baseUnit = getBaseUnitLabel(product.dimensionType);
  const inventoryValue = qty * price;
  const availableUnits = getUnitsForDimension(product.dimensionType);

  return (
    <div className="space-y-6">
      {/* Breadcrumb + back */}
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard/products"
          className="flex items-center gap-1.5 text-sm text-zinc-500 hover:text-white transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Products
        </Link>
        <span className="text-zinc-700">/</span>
        <span className="text-sm text-zinc-300 font-mono">{product.sku}</span>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left column — image + info */}
        <div className="lg:col-span-1 space-y-4">
          {/* Image */}
          <div className="overflow-hidden rounded-xl border border-white/[0.06] bg-white/[0.03] aspect-square">
            {product.imageUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={product.imageUrl}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center">
                <Package className="h-16 w-16 text-zinc-700" />
              </div>
            )}
          </div>

          {/* Key stats */}
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] divide-y divide-white/[0.04]">
            {[
              {
                label: "Price per " + baseUnit,
                value: formatINR(price),
                icon: DollarSign,
              },
              {
                label: `Stock (${baseUnit})`,
                value: qty.toLocaleString("en-IN"),
                icon: Warehouse,
              },
              ...(isAdmin
                ? [
                    {
                      label: "Inventory Value",
                      value: formatINR(inventoryValue),
                      icon: TrendingUp,
                    },
                  ]
                : []),
            ].map(({ label, value, icon: Icon }) => (
              <div key={label} className="flex items-center justify-between px-4 py-3">
                <div className="flex items-center gap-2 text-xs text-zinc-500">
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </div>
                <span className="text-sm font-semibold text-white tabular-nums">
                  {value}
                </span>
              </div>
            ))}
          </div>

          {/* Admin actions */}
          {isAdmin && <ProductActions productId={product.id} isActive={product.isActive} />}
        </div>

        {/* Right column — details */}
        <div className="lg:col-span-2 space-y-5">
          {/* Title + badges */}
          <div>
            <div className="flex items-start justify-between gap-3 flex-wrap">
              <div>
                <span className="font-mono text-xs text-zinc-500">{product.sku}</span>
                <h2 className="mt-1 text-2xl font-bold text-white">{product.name}</h2>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {!product.isActive && (
                  <span className="rounded-full border border-zinc-500/25 bg-zinc-500/15 px-2.5 py-0.5 text-xs font-medium text-zinc-400">
                    Inactive
                  </span>
                )}
              </div>
            </div>

            {product.description && (
              <p className="mt-3 text-sm text-zinc-400 leading-relaxed">
                {product.description}
              </p>
            )}
          </div>

          {/* Info grid */}
          <div className="grid grid-cols-2 gap-3">
            {[
              {
                icon: Layers,
                label: "Dimension Type",
                value: DIMENSION_LABELS[product.dimensionType],
              },
              {
                icon: Tag,
                label: "Category",
                value: product.category ?? "—",
              },
              {
                icon: Calendar,
                label: "Created",
                value: formatDate(product.createdAt),
              },
              {
                icon: Calendar,
                label: "Updated",
                value: formatDate(product.updatedAt),
              },
            ].map(({ icon: Icon, label, value }) => (
              <div
                key={label}
                className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-3"
              >
                <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-zinc-600 mb-1">
                  <Icon className="h-3 w-3" />
                  {label}
                </div>
                <p className="text-sm font-medium text-white">{value}</p>
              </div>
            ))}
          </div>

          {/* Unit conversion table */}
          <div className="rounded-xl border border-white/[0.06] bg-white/[0.02]">
            <div className="border-b border-white/[0.06] px-5 py-3">
              <h3 className="text-sm font-semibold text-white">
                Pricing in All Supported Units
              </h3>
              <p className="text-xs text-zinc-500 mt-0.5">
                Base unit: <span className="font-mono text-zinc-300">{baseUnit}</span> — stored internally at{" "}
                <span className="font-mono text-indigo-400">
                  {formatINR(price)}/{baseUnit}
                </span>
              </p>
            </div>
            <div className="divide-y divide-white/[0.04]">
              {availableUnits.map((unit) => {
                const qtyInUnit = fromBaseUnit(qty, unit.value);
                const pricePerUnit = price * (unit.value === "kg" ? 1000 : unit.value === "L" ? 1000 : 1);
                const conversionFactor =
                  unit.value === "kg" ? 1000 :
                  unit.value === "L" ? 1000 : 1;

                return (
                  <div
                    key={unit.value}
                    className="flex items-center justify-between px-5 py-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center rounded-md border border-white/[0.08] bg-white/[0.03] px-2 py-0.5 font-mono text-sm text-zinc-300">
                        {unit.shortLabel}
                      </span>
                      <span className="text-xs text-zinc-500">{unit.label}</span>
                      {unit.value !== baseUnit && (
                        <span className="text-[10px] text-zinc-600">
                          1 {unit.value} = {conversionFactor} {baseUnit}
                        </span>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-white tabular-nums">
                        {formatINR(pricePerUnit)}
                        <span className="text-xs font-normal text-zinc-500">/{unit.value}</span>
                      </p>
                      <p className="text-xs text-zinc-600 tabular-nums">
                        {qtyInUnit.toLocaleString("en-IN", { maximumFractionDigits: 4 })} {unit.value} available
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Usage stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-4 text-center">
              <p className="text-2xl font-bold text-white tabular-nums">
                {product._count.orderItems}
              </p>
              <p className="text-xs text-zinc-500 mt-1">Order Line Items</p>
            </div>
            <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-4 text-center">
              <p className="text-2xl font-bold text-white tabular-nums">
                {product._count.quotationItems}
              </p>
              <p className="text-xs text-zinc-500 mt-1">Quotation Line Items</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// placeholder for the icon used inline above
function TrendingUp({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
      <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
      <polyline points="17 6 23 6 23 12" />
    </svg>
  );
}
