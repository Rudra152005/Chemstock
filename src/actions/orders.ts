"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import { orderActionSchema } from "@/lib/validations";
import type { ActionResult } from "@/lib/types";

// ─── Get orders ───────────────────────────────────────────────────────────────

export async function getOrders(params?: {
  page?: number;
  limit?: number;
  status?: string;
}) {
  const session = await auth();
  if (!session?.user) return { orders: [], total: 0, page: 1, totalPages: 0 };

  const { page = 1, limit = 15, status } = params ?? {};
  const isAdmin = session.user.role === "ADMIN";

  const where = {
    ...(!isAdmin && { sellerId: session.user.id }),
    ...(status && { status: status as never }),
  };

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        seller: { select: { id: true, name: true, email: true } },
        items: {
          include: {
            product: {
              select: {
                id: true,
                sku: true,
                name: true,
                dimensionType: true,
                imageUrl: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.order.count({ where }),
  ]);

  return { orders, total, page, totalPages: Math.ceil(total / limit) };
}

// ─── Get single order ─────────────────────────────────────────────────────────

export async function getOrder(id: string) {
  const session = await auth();
  if (!session?.user) return null;

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      seller: { select: { id: true, name: true, email: true } },
      quotation: true,
      items: {
        include: {
          product: {
            select: {
              id: true,
              sku: true,
              name: true,
              dimensionType: true,
              imageUrl: true,
              basePricePerUnit: true,
            },
          },
        },
      },
    },
  });

  if (!order) return null;
  if (session.user.role !== "ADMIN" && order.sellerId !== session.user.id) {
    return null;
  }
  return order;
}

// ─── Update order status (Admin only) ────────────────────────────────────────

export async function updateOrderStatus(
  values: unknown
): Promise<ActionResult> {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    return { success: false, error: "Only admins can update order status" };
  }

  const parsed = orderActionSchema.safeParse(values);
  if (!parsed.success) {
    return { success: false, error: "Invalid request" };
  }

  const { orderId, action, notes } = parsed.data;
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return { success: false, error: "Order not found" };

  const now = new Date();
  const statusData: Record<string, unknown> = {
    status: action,
    ...(notes && { notes }),
  };

  if (action === "APPROVED") statusData.approvedAt = now;
  if (action === "REJECTED") statusData.rejectedAt = now;
  if (action === "FULFILLED") {
    statusData.fulfilledAt = now;
    // Deduct inventory for fulfilled orders
    const orderWithItems = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (orderWithItems) {
      await Promise.all(
        orderWithItems.items.map(async (item) => {
          const product = await prisma.product.findUnique({
            where: { id: item.productId },
          });
          if (!product) return;
          const currentQty = parseFloat(product.inventoryQty.toString());
          const deductQty = parseFloat(item.baseQty.toString());
          const newQty = Math.max(0, currentQty - deductQty);
          await prisma.product.update({
            where: { id: item.productId },
            data: { inventoryQty: newQty.toFixed(8) },
          });
        })
      );
    }
  }

  await prisma.order.update({
    where: { id: orderId },
    data: statusData,
  });

  // Mirror status to quotation
  await prisma.quotation.update({
    where: { id: order.quotationId },
    data: { status: action as never },
  });

  revalidatePath("/dashboard/orders");
  revalidatePath(`/dashboard/orders/${orderId}`);
  revalidatePath("/dashboard");
  return { success: true };
}

// ─── Admin dashboard stats ────────────────────────────────────────────────────

export async function getAdminStats() {
  const [
    totalProducts,
    activeProducts,
    pendingOrders,
    allProducts,
    revenueResult,
  ] = await Promise.all([
    prisma.product.count(),
    prisma.product.count({ where: { isActive: true } }),
    prisma.order.count({ where: { status: "PENDING" } }),
    prisma.product.findMany({
      select: { inventoryQty: true, basePricePerUnit: true },
    }),
    prisma.order.aggregate({
      where: { status: "FULFILLED" },
      _sum: { totalAmount: true },
    }),
  ]);

  const totalInventoryValue = allProducts.reduce((sum, p) => {
    const qty = parseFloat(p.inventoryQty.toString());
    const price = parseFloat(p.basePricePerUnit.toString());
    return sum + qty * price;
  }, 0);

  const totalRevenue = parseFloat(
    (revenueResult._sum.totalAmount ?? 0).toString()
  );

  return {
    totalProducts,
    activeProducts,
    totalInventoryValue,
    pendingOrders,
    totalRevenue,
  };
}

// ─── Seller dashboard stats ───────────────────────────────────────────────────

export async function getSellerStats(sellerId: string) {
  const [activeOrders, pendingQuotations] = await Promise.all([
    prisma.order.count({
      where: {
        sellerId,
        status: { in: ["PENDING", "APPROVED"] },
      },
    }),
    prisma.quotation.count({
      where: { sellerId, status: "PENDING" },
    }),
  ]);

  return { activeOrders, pendingQuotations };
}
