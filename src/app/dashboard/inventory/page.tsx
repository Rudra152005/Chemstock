import { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import { getCategories } from "@/actions/products";
import { InventoryTable } from "@/components/inventory/InventoryTable";

export const metadata: Metadata = {
  title: "Inventory Management | ChemStock Pro",
};

export default async function InventoryPage() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    redirect("/dashboard");
  }

  // Fetch all products to support client-side filtering/searching in the inventory list
  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      select: {
        id: true,
        sku: true,
        name: true,
        category: true,
        dimensionType: true,
        inventoryQty: true,
        basePricePerUnit: true,
        isActive: true,
      },
      orderBy: { sku: "asc" },
    }),
    getCategories(),
  ]);

  const serializedProducts = products.map(p => ({
    ...p,
    inventoryQty: p.inventoryQty.toString(),
    basePricePerUnit: p.basePricePerUnit.toString()
  }));

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div>
        <h2 className="text-xl font-bold text-white">Inventory Management</h2>
        <p className="mt-0.5 text-sm text-zinc-500">
          Monitor stock levels, calculate valuation, and adjust stock quantities.
        </p>
      </div>

      {/* Inventory Table Component */}
      <InventoryTable products={serializedProducts as any} categories={categories} />
    </div>
  );
}
