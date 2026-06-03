import { Metadata } from "next";
import { ProductForm } from "@/components/products/ProductForm";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "New Product | ChemStock Pro",
};

export default async function NewProductPage() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    redirect("/dashboard/products");
  }

  return <ProductForm />;
}
