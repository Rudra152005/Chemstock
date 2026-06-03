"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import { productSchema, productUpdateSchema } from "@/lib/validations";
import type { ActionResult } from "@/lib/types";

// ─── Get all products ─────────────────────────────────────────────────────────

export async function getProducts(params?: {
  search?: string;
  category?: string;
  dimensionType?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}) {
  const {
    search = "",
    category,
    dimensionType,
    isActive,
    page = 1,
    limit = 20,
  } = params ?? {};

  const where = {
    ...(search && {
      OR: [
        { name: { contains: search, mode: "insensitive" as const } },
        { sku: { contains: search, mode: "insensitive" as const } },
        { description: { contains: search, mode: "insensitive" as const } },
        { category: { contains: search, mode: "insensitive" as const } },
      ],
    }),
    ...(category && { category }),
    ...(dimensionType && { dimensionType: dimensionType as never }),
    ...(isActive !== undefined && { isActive }),
  };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.product.count({ where }),
  ]);

  return { products, total, page, limit, totalPages: Math.ceil(total / limit) };
}

// ─── Get single product ───────────────────────────────────────────────────────

export async function getProduct(id: string) {
  return prisma.product.findUnique({
    where: { id },
    include: {
      _count: { select: { orderItems: true, quotationItems: true } },
    },
  });
}

// ─── Get product categories ───────────────────────────────────────────────────

export async function getCategories(): Promise<string[]> {
  const results = await prisma.product.findMany({
    where: { category: { not: null }, isActive: true },
    select: { category: true },
    distinct: ["category"],
    orderBy: { category: "asc" },
  });
  return results.map((r) => r.category!).filter(Boolean);
}

// ─── Create product ───────────────────────────────────────────────────────────

export async function createProduct(
  formData: FormData
): Promise<ActionResult<{ id: string }>> {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return { success: false, error: "Unauthorized" };
  }

  const raw = Object.fromEntries(formData.entries());
  const parsed = productSchema.safeParse({
    ...raw,
    isActive: raw.isActive === "true",
  });

  if (!parsed.success) {
    return {
      success: false,
      error: "Validation failed",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const product = await prisma.product.create({
      data: {
        ...parsed.data,
        description: parsed.data.description || null,
        category: parsed.data.category || null,
        imageUrl: parsed.data.imageUrl || null,
      },
    });
    revalidatePath("/dashboard/products");
    revalidatePath("/dashboard/inventory");
    return { success: true, data: { id: product.id } };
  } catch (err: unknown) {
    const e = err as { code?: string };
    if (e?.code === "P2002") {
      return { success: false, error: "A product with this SKU already exists" };
    }
    return { success: false, error: "Failed to create product" };
  }
}

// ─── Update product ───────────────────────────────────────────────────────────

export async function updateProduct(
  formData: FormData
): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return { success: false, error: "Unauthorized" };
  }

  const raw = Object.fromEntries(formData.entries());
  const parsed = productUpdateSchema.safeParse({
    ...raw,
    isActive: raw.isActive === "true",
  });

  if (!parsed.success) {
    return {
      success: false,
      error: "Validation failed",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { id, ...data } = parsed.data;

  try {
    await prisma.product.update({
      where: { id },
      data: {
        ...data,
        description: data.description || null,
        category: data.category || null,
        imageUrl: data.imageUrl || null,
      },
    });
    revalidatePath("/dashboard/products");
    revalidatePath(`/dashboard/products/${id}`);
    revalidatePath("/dashboard/inventory");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to update product" };
  }
}

// ─── Delete product ───────────────────────────────────────────────────────────

export async function deleteProduct(id: string): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return { success: false, error: "Unauthorized" };
  }

  try {
    // Soft delete
    await prisma.product.update({
      where: { id },
      data: { isActive: false },
    });
    revalidatePath("/dashboard/products");
    revalidatePath("/dashboard/inventory");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to delete product" };
  }
}

// ─── Adjust inventory ─────────────────────────────────────────────────────────

export async function adjustInventory(
  productId: string,
  delta: string,
): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return { success: false, error: "Unauthorized" };
  }

  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) return { success: false, error: "Product not found" };

  const currentQty = parseFloat(product.inventoryQty.toString());
  const deltaNum = parseFloat(delta);
  const newQty = currentQty + deltaNum;

  if (newQty < 0) {
    return { success: false, error: "Inventory cannot go below 0" };
  }

  try {
    await prisma.product.update({
      where: { id: productId },
      data: { inventoryQty: newQty.toFixed(8) },
    });
    revalidatePath("/dashboard/inventory");
    revalidatePath(`/dashboard/products/${productId}`);
    return { success: true };
  } catch {
    return { success: false, error: "Failed to adjust inventory" };
  }
}
