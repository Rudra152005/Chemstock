"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import { quotationSchema } from "@/lib/validations";
import { toBaseUnit } from "@/lib/units";
import type { SupportedUnit } from "@/lib/units";
import type { ActionResult } from "@/lib/types";

// ─── Create Quotation ─────────────────────────────────────────────────────────

export async function createQuotation(
  values: unknown
): Promise<ActionResult<{ id: string }>> {
  const session = await auth();
  if (!session?.user || session.user.role !== "SELLER") {
    return { success: false, error: "Only sellers can create quotations" };
  }

  const parsed = quotationSchema.safeParse(values);
  if (!parsed.success) {
    return {
      success: false,
      error: "Validation failed",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  const { notes, items } = parsed.data;

  // Fetch all referenced products in one query
  const productIds = items.map((i) => i.productId);
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, isActive: true },
  });

  if (products.length !== productIds.length) {
    return { success: false, error: "One or more products not found or inactive" };
  }

  const productMap = new Map(products.map((p) => [p.id, p]));

  // Build line items with conversions
  let totalAmount = 0;
  const lineItems = items.map((item) => {
    const product = productMap.get(item.productId)!;
    const requestedQtyNum = parseFloat(item.requestedQty);
    const baseQty = toBaseUnit(requestedQtyNum, item.requestedUnit as SupportedUnit);
    const unitPrice = parseFloat(product.basePricePerUnit.toString());
    const lineTotal = baseQty * unitPrice;
    totalAmount += lineTotal;

    return {
      productId: item.productId,
      requestedUnit: item.requestedUnit,
      requestedQty: requestedQtyNum.toFixed(8),
      baseQty: baseQty.toFixed(8),
      unitPrice: unitPrice.toFixed(8),
      lineTotal: lineTotal.toFixed(8),
    };
  });

  try {
    const quotation = await prisma.quotation.create({
      data: {
        sellerId: session.user.id,
        notes: notes || null,
        totalAmount: totalAmount.toFixed(8),
        items: { create: lineItems },
      },
    });

    revalidatePath("/dashboard/quotations");
    return { success: true, data: { id: quotation.id } };
  } catch {
    return { success: false, error: "Failed to create quotation" };
  }
}

// ─── Get Quotations ───────────────────────────────────────────────────────────

export async function getQuotations(params?: {
  page?: number;
  limit?: number;
  status?: string;
}) {
  const session = await auth();
  if (!session?.user) return { quotations: [], total: 0, page: 1, totalPages: 0 };

  const { page = 1, limit = 15, status } = params ?? {};
  const isAdmin = session.user.role === "ADMIN";

  const where = {
    ...(!isAdmin && { sellerId: session.user.id }),
    ...(status && { status: status as never }),
  };

  const [quotations, total] = await Promise.all([
    prisma.quotation.findMany({
      where,
      include: {
        seller: { select: { id: true, name: true, email: true } },
        items: {
          include: {
            product: {
              select: { id: true, sku: true, name: true, dimensionType: true, imageUrl: true },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.quotation.count({ where }),
  ]);

  return {
    quotations,
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
}

// ─── Get single quotation ─────────────────────────────────────────────────────

export async function getQuotation(id: string) {
  const session = await auth();
  if (!session?.user) return null;

  const quotation = await prisma.quotation.findUnique({
    where: { id },
    include: {
      seller: { select: { id: true, name: true, email: true } },
      items: {
        include: {
          product: {
            select: { id: true, sku: true, name: true, dimensionType: true, imageUrl: true },
          },
        },
      },
      order: true,
    },
  });

  // Sellers can only see their own
  if (!quotation) return null;
  if (session.user.role !== "ADMIN" && quotation.sellerId !== session.user.id) {
    return null;
  }

  return quotation;
}

// ─── Convert quotation → order ────────────────────────────────────────────────

export async function convertToOrder(
  quotationId: string
): Promise<ActionResult<{ id: string }>> {
  const session = await auth();
  if (!session?.user) return { success: false, error: "Unauthorized" };

  const quotation = await prisma.quotation.findUnique({
    where: { id: quotationId },
    include: { items: true, order: true },
  });

  if (!quotation) return { success: false, error: "Quotation not found" };
  if (session.user.role !== "ADMIN" && quotation.sellerId !== session.user.id) {
    return { success: false, error: "Unauthorized" };
  }
  if (quotation.order) {
    return { success: false, error: "This quotation already has an order" };
  }

  try {
    const order = await prisma.order.create({
      data: {
        quotationId,
        sellerId: quotation.sellerId,
        totalAmount: quotation.totalAmount,
        notes: quotation.notes,
        items: {
          create: quotation.items.map((item) => ({
            productId: item.productId,
            requestedUnit: item.requestedUnit,
            requestedQty: item.requestedQty,
            baseQty: item.baseQty,
            unitPrice: item.unitPrice,
            lineTotal: item.lineTotal,
          })),
        },
      },
    });

    await prisma.quotation.update({
      where: { id: quotationId },
      data: { status: "PENDING" },
    });

    revalidatePath("/dashboard/quotations");
    revalidatePath("/dashboard/orders");
    return { success: true, data: { id: order.id } };
  } catch {
    return { success: false, error: "Failed to convert quotation to order" };
  }
}
