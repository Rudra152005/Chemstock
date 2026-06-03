import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { productService } from '@/services/productService';
import { z } from 'zod';

const createProductSchema = z.object({
  sku: z.string().min(2, 'SKU must be at least 2 characters'),
  name: z.string().min(2, 'Name must be at least 2 characters'),
  description: z.string().optional().nullable(),
  category: z.string().min(2, 'Category must be at least 2 characters'),
  baseUnit: z.enum(['g', 'mL', 'item']),
  basePrice: z.number().positive('Price must be greater than zero'),
  stockQuantity: z.number().nonnegative('Stock cannot be negative'),
});

// GET /api/products
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search') || undefined;
  const category = searchParams.get('category') || undefined;
  const sortByParam = searchParams.get('sortBy') || 'createdAt';
  const sortOrderParam = searchParams.get('sortOrder') || 'desc';
  const pageParam = parseInt(searchParams.get('page') || '1', 10);
  const limitParam = parseInt(searchParams.get('limit') || '10', 10);

  const validSortBy = ['name', 'sku', 'category', 'stockQuantity', 'basePrice', 'createdAt'] as const;
  const sortBy = validSortBy.includes(sortByParam as any) ? (sortByParam as any) : 'createdAt';
  const sortOrder = sortOrderParam === 'asc' ? 'asc' : 'desc';

  try {
    const [{ products, total }, categories] = await Promise.all([
      productService.listProducts({
        search,
        category,
        sortBy,
        sortOrder,
        page: pageParam,
        limit: limitParam,
      }),
      productService.getCategories(),
    ]);

    return NextResponse.json({
      products,
      total,
      categories,
      page: pageParam,
      limit: limitParam,
      totalPages: Math.ceil(total / limitParam),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch products' }, { status: 500 });
  }
}

// POST /api/products (Admin Only)
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  if (session.user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden: Admin access required' }, { status: 403 });
  }

  try {
    const body = await request.json();
    const validatedData = createProductSchema.parse(body);

    const product = await productService.createProduct({
      sku: validatedData.sku,
      name: validatedData.name,
      description: validatedData.description || null,
      category: validatedData.category,
      baseUnit: validatedData.baseUnit,
      basePrice: validatedData.basePrice,
      stockQuantity: validatedData.stockQuantity,
    });

    return NextResponse.json(product, { status: 201 });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: error.message || 'Failed to create product' }, { status: 400 });
  }
}
