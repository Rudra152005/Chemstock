import prisma from '@/lib/prisma';
import { Order as PrismaOrder, OrderItem as PrismaOrderItem } from '@prisma/client';

export interface OrderItemDto {
  id: string;
  orderId: string;
  productId: string;
  productName?: string;
  productSku?: string;
  quantity: number;
  orderUnit: string;
  convertedQuantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface OrderDto {
  id: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  totalAmount: number;
  status: string;
  createdAt: Date;
  items?: OrderItemDto[];
}

function mapOrderItem(item: PrismaOrderItem & { product?: { name: string; sku: string } }): OrderItemDto {
  return {
    id: item.id,
    orderId: item.orderId,
    productId: item.productId,
    productName: item.product?.name,
    productSku: item.product?.sku,
    quantity: item.quantity.toNumber(),
    orderUnit: item.orderUnit,
    convertedQuantity: item.convertedQuantity.toNumber(),
    unitPrice: item.unitPrice.toNumber(),
    totalPrice: item.totalPrice.toNumber(),
  };
}

function mapOrder(
  o: PrismaOrder & { items?: (PrismaOrderItem & { product?: { name: string; sku: string } })[]; user?: { name: string | null; email: string } }
): OrderDto {
  return {
    id: o.id,
    userId: o.userId,
    userName: o.user?.name || undefined,
    userEmail: o.user?.email || undefined,
    totalAmount: o.totalAmount.toNumber(),
    status: o.status,
    createdAt: o.createdAt,
    items: o.items?.map(mapOrderItem),
  };
}

export class OrderRepository {
  async create(
    userId: string,
    totalAmount: number,
    items: Omit<OrderItemDto, 'id' | 'orderId' | 'productName' | 'productSku'>[]
  ): Promise<OrderDto> {
    const created = await prisma.order.create({
      data: {
        userId,
        totalAmount,
        status: 'PENDING',
        items: {
          create: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            orderUnit: item.orderUnit,
            convertedQuantity: item.convertedQuantity,
            unitPrice: item.unitPrice,
            totalPrice: item.totalPrice,
          })),
        },
      },
      include: {
        items: {
          include: {
            product: {
              select: { name: true, sku: true },
            },
          },
        },
        user: {
          select: { name: true, email: true },
        },
      },
    });

    return mapOrder(created);
  }

  async findById(id: string): Promise<OrderDto | null> {
    const o = await prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: {
              select: { name: true, sku: true },
            },
          },
        },
        user: {
          select: { name: true, email: true },
        },
      },
    });

    return o ? mapOrder(o) : null;
  }

  async listByUser(userId: string): Promise<OrderDto[]> {
    const list = await prisma.order.findMany({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              select: { name: true, sku: true },
            },
          },
        },
        user: {
          select: { name: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return list.map(mapOrder);
  }

  async listAll(): Promise<OrderDto[]> {
    const list = await prisma.order.findMany({
      include: {
        items: {
          include: {
            product: {
              select: { name: true, sku: true },
            },
          },
        },
        user: {
          select: { name: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return list.map(mapOrder);
  }

  async updateStatus(id: string, status: string): Promise<OrderDto> {
    const updated = await prisma.order.update({
      where: { id },
      data: { status },
      include: {
        items: {
          include: {
            product: {
              select: { name: true, sku: true },
            },
          },
        },
        user: {
          select: { name: true, email: true },
        },
      },
    });

    return mapOrder(updated);
  }
}

export const orderRepository = new OrderRepository();
