import { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getProduct } from "@/actions/products";
import { ProductForm } from "@/components/products/ProductForm";
import { auth } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Edit Product | ChemStock Pro",
};

interface Props {
  params: Promise<{ id: string }>;
}

export default async function EditProductPage({ params }: Props) {
  const { id } = await params;
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    redirect("/dashboard/products");
  }

  const product = await getProduct(id);
  if (!product) {
    notFound();
  }

  const initialValues = {
    id: product.id,
    sku: product.sku,
    name: product.name,
    description: product.description,
    category: product.category,
    imageUrl: product.imageUrl,
    dimensionType: product.dimensionType,
    inventoryQty: product.inventoryQty.toString(),
    basePricePerUnit: product.basePricePerUnit.toString(),
    isActive: product.isActive,
  };

  return <ProductForm initialValues={initialValues} />;
}
