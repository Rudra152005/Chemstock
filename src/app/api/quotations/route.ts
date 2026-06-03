import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { quotationService } from '@/services/quotationService';
import { z } from 'zod';

const quotationItemSchema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  quantity: z.number().positive('Quantity must be greater than zero'),
  selectedUnit: z.string().min(1, 'Selected unit is required'),
});

const createQuotationSchema = z.object({
  items: z.array(quotationItemSchema).nonempty('At least one item is required'),
});

// GET /api/quotations
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    let quotations;
    if (session.user.role === 'ADMIN') {
      quotations = await quotationService.listAllQuotations();
    } else {
      quotations = await quotationService.listQuotationsByUser(session.user.id);
    }

    return NextResponse.json(quotations);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to fetch quotations' }, { status: 500 });
  }
}

// POST /api/quotations
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const validatedData = createQuotationSchema.parse(body);

    const quotation = await quotationService.createQuotation(session.user.id, validatedData.items);
    return NextResponse.json(quotation, { status: 201 });
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: error.errors[0].message }, { status: 400 });
    }
    return NextResponse.json({ error: error.message || 'Failed to create quotation' }, { status: 400 });
  }
}
