import { Metadata } from "next";
import Link from "next/link";
import { getProducts, getCategories } from "@/actions/products";
import { auth } from "@/lib/auth";
import { formatINR, prismaDecimalToNumber } from "@/lib/pricing";
import { getBaseUnitLabel } from "@/lib/units";
import { formatDate } from "@/lib/utils";
import { EmptyState } from "@/components/shared/EmptyState";
import { Package, Plus, Search, SlidersHorizontal } from "lucide-react";
import { DimensionType } from "@prisma/client";

export const metadata: Metadata = { title: "Products" };

const DIMENSION_LABELS: Record<DimensionType, string> = {
  WEIGHT: "Weight",
  VOLUME: "Volume",
  COUNT: "Count",
};

const DIMENSION_COLORS: Record<DimensionType, string> = {
  WEIGHT: "bg-violet-500/15 text-violet-400 border-violet-500/25",
  VOLUME: "bg-cyan-500/15 text-cyan-400 border-cyan-500/25",
  COUNT: "bg-orange-500/15 text-orange-400 border-orange-500/25",
};

interface Props {
  searchParams: Promise<{
    q?: string;
    category?: string;
    dimension?: string;
    page?: string;
  }>;
}

export default async function ProductsPage({ searchParams }: Props) {
  const session = await auth();
  const isAdmin = session?.user?.role === "ADMIN";
  const params = await searchParams;

  const page = parseInt(params.page ?? "1");
  const [{ products, total, totalPages }, categories] = await Promise.all([
    getProducts({
      search: params.q,
      category: params.category,
      dimensionType: params.dimension,
      isActive: isAdmin ? undefined : true,
      page,
      limit: 18,
    }),
    getCategories(),
  ]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white">Products</h2>
          <p className="mt-0.5 text-sm text-zinc-500">
            {total} product{total !== 1 ? "s" : ""} in catalog
          </p>
        </div>
        {isAdmin && (
          <Link
            href="/dashboard/products/new"
            id="btn-add-product"
            className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 shadow-lg shadow-indigo-600/20"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <form className="relative flex-1 min-w-48 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
          <input
            name="q"
            defaultValue={params.q}
            placeholder="Search products, SKU…"
            className="w-full rounded-lg border border-white/[0.08] bg-white/[0.03] pl-9 pr-4 py-2 text-sm text-white placeholder:text-zinc-600 outline-none focus:border-indigo-500/60 focus:ring-1 focus:ring-indigo-500/30 transition"
          />
        </form>

        {/* Category filter chips */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <Link
            href="/dashboard/products"
            className={`rounded-full px-3 py-1 text-xs font-medium border transition ${
              !params.category && !params.dimension
                ? "bg-indigo-600/20 text-indigo-400 border-indigo-500/30"
                : "border-white/[0.08] text-zinc-400 hover:text-white hover:border-white/[0.15]"
            }`}
          >
            All
          </Link>
          {(["WEIGHT", "VOLUME", "COUNT"] as DimensionType[]).map((dim) => (
            <Link
              key={dim}
              href={`/dashboard/products?dimension=${dim}`}
              className={`rounded-full px-3 py-1 text-xs font-medium border transition ${
                params.dimension === dim
                  ? "bg-indigo-600/20 text-indigo-400 border-indigo-500/30"
                  : "border-white/[0.08] text-zinc-400 hover:text-white hover:border-white/[0.15]"
              }`}
            >
              {DIMENSION_LABELS[dim]}
            </Link>
          ))}
          {categories.map((cat) => (
            <Link
              key={cat}
              href={`/dashboard/products?category=${encodeURIComponent(cat)}`}
              className={`rounded-full px-3 py-1 text-xs font-medium border transition ${
                params.category === cat
                  ? "bg-indigo-600/20 text-indigo-400 border-indigo-500/30"
                  : "border-white/[0.08] text-zinc-400 hover:text-white hover:border-white/[0.15]"
              }`}
            >
              {cat}
            </Link>
          ))}
        </div>
      </div>

      {/* Product grid */}
      {products.length === 0 ? (
        <EmptyState
          icon={Package}
          title="No products found"
          description="Try adjusting your search or filters."
          action={
            isAdmin ? (
              <Link
                href="/dashboard/products/new"
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500 transition"
              >
                <Plus className="h-4 w-4" />
                Add First Product
              </Link>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => {
            const qty = prismaDecimalToNumber(product.inventoryQty);
            const price = prismaDecimalToNumber(product.basePricePerUnit);
            const baseUnit = getBaseUnitLabel(product.dimensionType);
            const inventoryValue = qty * price;

            return (
              <Link
                key={product.id}
                href={`/dashboard/products/${product.id}`}
                className="group flex flex-col rounded-xl border border-white/[0.06] bg-white/[0.02] p-5 transition hover:border-white/[0.12] hover:bg-white/[0.04]"
              >
                {/* Image */}
                <div className="mb-4 h-32 overflow-hidden rounded-lg bg-white/[0.04]">
                  {product.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={product.imageUrl}
                      alt={product.name}
                      className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center">
                      <Package className="h-10 w-10 text-zinc-700" />
                    </div>
                  )}
                </div>

                {/* Meta */}
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="font-mono text-xs text-zinc-500">{product.sku}</span>
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                      DIMENSION_COLORS[product.dimensionType]
                    }`}
                  >
                    {DIMENSION_LABELS[product.dimensionType]}
                  </span>
                </div>

                <h3 className="text-sm font-semibold text-white leading-tight mb-1 group-hover:text-indigo-300 transition">
                  {product.name}
                </h3>

                {product.category && (
                  <p className="text-xs text-zinc-600 mb-3">{product.category}</p>
                )}

                <div className="mt-auto border-t border-white/[0.06] pt-3 grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-zinc-600">Price / {baseUnit}</p>
                    <p className="text-sm font-semibold text-white tabular-nums">
                      {formatINR(price)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-zinc-600">Stock ({baseUnit})</p>
                    <p className="text-sm font-semibold text-white tabular-nums">
                      {qty.toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>

                {isAdmin && (
                  <p className="mt-2 text-[10px] text-zinc-600 tabular-nums">
                    Value: {formatINR(inventoryValue)}
                  </p>
                )}

                {!product.isActive && (
                  <span className="mt-2 inline-flex items-center rounded-full bg-zinc-500/15 border border-zinc-500/25 px-2 py-0.5 text-[10px] font-medium text-zinc-400">
                    Inactive
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-1 pt-2">
          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
            <Link
              key={p}
              href={`/dashboard/products?page=${p}${params.q ? `&q=${params.q}` : ""}${params.dimension ? `&dimension=${params.dimension}` : ""}`}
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
