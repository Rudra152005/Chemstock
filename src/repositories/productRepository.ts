import prisma from '@/lib/prisma';
import { Product as PrismaProduct } from '@prisma/client';

export interface ProductDto {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  category: string;
  baseUnit: string;
  basePrice: number;
  stockQuantity: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ListProductsParams {
  search?: string;
  category?: string;
  sortBy?: 'name' | 'sku' | 'category' | 'stockQuantity' | 'basePrice' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

function mapProduct(p: PrismaProduct): ProductDto {
  return {
    id: p.id,
    sku: p.sku,
    name: p.name,
    description: p.description,
    category: p.category,
    baseUnit: p.baseUnit,
    basePrice: p.basePrice.toNumber(),
    stockQuantity: p.stockQuantity.toNumber(),
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}

export class ProductRepository {
  async list(params: ListProductsParams): Promise<{ products: ProductDto[]; total: number }> {
    const {
      search = '',
      category = '',
      sortBy = 'createdAt',
      sortOrder = 'desc',
      page = 1,
      limit = 10,
    } = params;

    const skip = (page - 1) * limit;

    const where: any = {};

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (category && category !== 'All') {
      where.category = { equals: category, mode: 'insensitive' };
    }

    const [items, total] = await Promise.all([
      prisma.product.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: limit,
      }),
      prisma.product.count({ where }),
    ]);

    return {
      products: items.map(mapProduct),
      total,
    };
  }

  async findById(id: string): Promise<ProductDto | null> {
    const item = await prisma.product.findUnique({ where: { id } });
    return item ? mapProduct(item) : null;
  }

  async findBySku(sku: string): Promise<ProductDto | null> {
    const item = await prisma.product.findUnique({ where: { sku } });
    return item ? mapProduct(item) : null;
  }

  async create(data: Omit<ProductDto, 'id' | 'createdAt' | 'updatedAt'>): Promise<ProductDto> {
    const item = await prisma.product.create({
      data: {
        sku: data.sku,
        name: data.name,
        description: data.description,
        category: data.category,
        baseUnit: data.baseUnit,
        basePrice: data.basePrice,
        stockQuantity: data.stockQuantity,
      },
    });
    return mapProduct(item);
  }

  async update(id: string, data: Partial<Omit<ProductDto, 'id' | 'createdAt' | 'updatedAt'>>): Promise<ProductDto> {
    const updateData: any = { ...data };
    const item = await prisma.product.update({
      where: { id },
      data: updateData,
    });
    return mapProduct(item);
  }

  async delete(id: string): Promise<void> {
    await prisma.product.delete({ where: { id } });
  }

  async updateStock(id: string, quantityChangeInBaseUnit: number): Promise<ProductDto> {
    // We increment or decrement the stock quantity
    const item = await prisma.product.update({
      where: { id },
      data: {
        stockQuantity: {
          increment: quantityChangeInBaseUnit,
        },
      },
    });
    return mapProduct(item);
  }

  async getCategories(): Promise<string[]> {
    const categories = await prisma.product.findMany({
      select: { category: true },
      distinct: ['category'],
    });
    return categories.map((c) => c.category);
  }
}

export const productRepository = new ProductRepository();
