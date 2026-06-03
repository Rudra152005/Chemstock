import { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import { QuotationBuilder } from "@/components/quotations/QuotationBuilder";

export const metadata: Metadata = {
  title: "New Quotation | ChemStock Pro",
};

export default async function NewQuotationPage() {
  const session = await auth();
  if (session?.user?.role !== "SELLER") {
    redirect("/dashboard");
  }

  // Fetch active products for quotation selection
  const products = await prisma.product.findMany({
    where: { isActive: true },
    select: {
      id: true,
      sku: true,
      name: true,
      category: true,
      dimensionType: true,
      basePricePerUnit: true,
      inventoryQty: true,
      imageUrl: true,
    },
    orderBy: { sku: "asc" },
  });

  const serializedProducts = products.map(p => ({
    ...p,
    inventoryQty: p.inventoryQty.toString(),
    basePricePerUnit: p.basePricePerUnit.toString()
  }));

  return <QuotationBuilder products={serializedProducts as any} />;
}
