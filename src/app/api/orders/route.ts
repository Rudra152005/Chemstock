import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { orderService } from '@/services/orderService';
import { z } from 'zod';

const orderItemSchema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  quantity: z.number().positive('Quantity must be greater than zero'),
  orderUnit: z.string().min(1, 'Order unit is required'),
});

const createOrderSchema = z.object({
  quotationId: z.string().optional(),
  items: z.array(orderItemSchema).optional(),
});

// GET /api/orders
export async function GET(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    let orders;

    if (session.user.role === 'ADMIN') {
      orders = await orderService.listAllOrders();
    } else {
      orders = await orderService.listOrdersByUser(session.user.id);
    }

    return NextResponse.json(orders);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch orders' },
      { status: 500 }
    );
  }
}

// POST /api/orders
export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);

  if (!session) {
    return NextResponse.json(
      { error: 'Unauthorized' },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const validatedData = createOrderSchema.parse(body);

    // Flow 1: Convert Quotation to Order
    if (validatedData.quotationId) {
      const order = await orderService.convertQuotationToOrder(
        validatedData.quotationId,
        session.user.id
      );

      return NextResponse.json(order, { status: 201 });
    }

    // Flow 2: Create Manual Order
    if (validatedData.items && validatedData.items.length > 0) {
      const order = await orderService.createOrder(
        session.user.id,
        validatedData.items
      );

      return NextResponse.json(order, { status: 201 });
    }

    return NextResponse.json(
      {
        error:
          'Provide either a quotationId or a list of items to place an order.',
      },
      { status: 400 }
    );
  } catch (error: any) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        {
          error: error.issues[0]?.message || 'Validation failed',
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        error: error.message || 'Failed to place order',
      },
      { status: 400 }
    );
  }
}