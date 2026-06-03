import prisma from '@/lib/prisma';
import { Quotation as PrismaQuotation, QuotationItem as PrismaQuotationItem } from '@prisma/client';

export interface QuotationItemDto {
  id: string;
  quotationId: string;
  productId: string;
  productName?: string;
  productSku?: string;
  quantity: number;
  selectedUnit: string;
  convertedQuantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface QuotationDto {
  id: string;
  userId: string;
  userName?: string;
  userEmail?: string;
  totalAmount: number;
  status: string;
  createdAt: Date;
  items?: QuotationItemDto[];
}

function mapQuotationItem(item: PrismaQuotationItem & { product?: { name: string; sku: string } }): QuotationItemDto {
  return {
    id: item.id,
    quotationId: item.quotationId,
    productId: item.productId,
    productName: item.product?.name,
    productSku: item.product?.sku,
    quantity: item.quantity.toNumber(),
    selectedUnit: item.selectedUnit,
    convertedQuantity: item.convertedQuantity.toNumber(),
    unitPrice: item.unitPrice.toNumber(),
    totalPrice: item.totalPrice.toNumber(),
  };
}

function mapQuotation(
  q: PrismaQuotation & { items?: (PrismaQuotationItem & { product?: { name: string; sku: string } })[]; user?: { name: string | null; email: string } }
): QuotationDto {
  return {
    id: q.id,
    userId: q.userId,
    userName: q.user?.name || undefined,
    userEmail: q.user?.email || undefined,
    totalAmount: q.totalAmount.toNumber(),
    status: q.status,
    createdAt: q.createdAt,
    items: q.items?.map(mapQuotationItem),
  };
}

export class QuotationRepository {
  async create(
    userId: string,
    totalAmount: number,
    items: Omit<QuotationItemDto, 'id' | 'quotationId' | 'productName' | 'productSku'>[]
  ): Promise<QuotationDto> {
    const created = await prisma.quotation.create({
      data: {
        userId,
        totalAmount,
        status: 'DRAFT',
        items: {
          create: items.map((item) => ({
            productId: item.productId,
            quantity: item.quantity,
            selectedUnit: item.selectedUnit,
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

    return mapQuotation(created);
  }

  async findById(id: string): Promise<QuotationDto | null> {
    const q = await prisma.quotation.findUnique({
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

    return q ? mapQuotation(q) : null;
  }

  async listByUser(userId: string): Promise<QuotationDto[]> {
    const list = await prisma.quotation.findMany({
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

    return list.map(mapQuotation);
  }

  async listAll(): Promise<QuotationDto[]> {
    const list = await prisma.quotation.findMany({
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

    return list.map(mapQuotation);
  }

  async updateStatus(id: string, status: string): Promise<QuotationDto> {
    const updated = await prisma.quotation.update({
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

    return mapQuotation(updated);
  }
}

export const quotationRepository = new QuotationRepository();
