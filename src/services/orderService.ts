import prisma from '@/lib/prisma';
import { orderRepository, OrderDto, OrderItemDto } from '@/repositories/orderRepository';
import { productRepository } from '@/repositories/productRepository';
import { quotationRepository } from '@/repositories/quotationRepository';
import { calculateTotalPrice, areUnitsCompatible, convertFromBaseUnit } from '@/lib/utils/unitConverter';

export class OrderService {
  async createOrder(
    userId: string,
    items: { productId: string; quantity: number; orderUnit: string }[]
  ): Promise<OrderDto> {
    if (!items || items.length === 0) {
      throw new Error('Order must contain at least one item.');
    }

    // Run the entire order creation inside a transaction
    return prisma.$transaction(async (tx) => {
      const calculatedItems = [];
      let totalAmount = 0;

      for (const item of items) {
        // 1. Fetch product inside transaction to ensure fresh data
        const product = await tx.product.findUnique({
          where: { id: item.productId },
        });

        if (!product) {
          throw new Error(`Product with ID ${item.productId} not found.`);
        }

        // 2. Verify unit compatibility
        if (!areUnitsCompatible(product.baseUnit, item.orderUnit)) {
          throw new Error(
            `Incompatible units for Product "${product.name}": base is "${product.baseUnit}", ordered "${item.orderUnit}".`
          );
        }

        if (item.quantity <= 0) {
          throw new Error(`Quantity for product "${product.name}" must be greater than zero.`);
        }

        // 3. Calculate converted quantities & totals
        const calc = calculateTotalPrice(
          product.basePrice.toNumber(),
          product.baseUnit,
          item.quantity,
          item.orderUnit
        );

        // 4. Verify stock availability (Prisma Decimal vs number)
        const availableStock = product.stockQuantity.toNumber();
        if (calc.convertedQuantity > availableStock) {
          const availableInSelectedUnit = convertFromBaseUnit(availableStock, item.orderUnit);
          throw new Error(
            `Insufficient stock for "${product.name}". Requested: ${item.quantity} ${item.orderUnit}, Available: ${availableInSelectedUnit.toFixed(2)} ${item.orderUnit}.`
          );
        }

        // 5. Deduct stock quantity
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stockQuantity: {
              decrement: calc.convertedQuantity,
            },
          },
        });

        calculatedItems.push({
          productId: item.productId,
          quantity: item.quantity,
          orderUnit: item.orderUnit,
          convertedQuantity: calc.convertedQuantity,
          unitPrice: calc.unitPrice,
          totalPrice: calc.totalPrice,
        });

        totalAmount += calc.totalPrice;
      }

      // 6. Create Order and OrderItems
      const createdOrder = await tx.order.create({
        data: {
          userId,
          totalAmount,
          status: 'PENDING',
          items: {
            create: calculatedItems.map((ci) => ({
              productId: ci.productId,
              quantity: ci.quantity,
              orderUnit: ci.orderUnit,
              convertedQuantity: ci.convertedQuantity,
              unitPrice: ci.unitPrice,
              totalPrice: ci.totalPrice,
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

      // Map Prisma order fields back to OrderDto
      return {
        id: createdOrder.id,
        userId: createdOrder.userId,
        userName: createdOrder.user?.name || undefined,
        userEmail: createdOrder.user?.email || undefined,
        totalAmount: createdOrder.totalAmount.toNumber(),
        status: createdOrder.status,
        createdAt: createdOrder.createdAt,
        items: createdOrder.items.map((oi) => ({
          id: oi.id,
          orderId: oi.orderId,
          productId: oi.productId,
          productName: oi.product?.name,
          productSku: oi.product?.sku,
          quantity: oi.quantity.toNumber(),
          orderUnit: oi.orderUnit,
          convertedQuantity: oi.convertedQuantity.toNumber(),
          unitPrice: oi.unitPrice.toNumber(),
          totalPrice: oi.totalPrice.toNumber(),
        })),
      };
    });
  }

  async convertQuotationToOrder(quotationId: string, userId: string): Promise<OrderDto> {
    const quotation = await quotationRepository.findById(quotationId);
    if (!quotation) {
      throw new Error('Quotation not found.');
    }

    if (quotation.status === 'CONVERTED') {
      throw new Error('This quotation has already been converted to an order.');
    }

    if (!quotation.items || quotation.items.length === 0) {
      throw new Error('Cannot convert an empty quotation.');
    }

    // Map quotation items to order items structure
    const orderItems = quotation.items.map((qi) => ({
      productId: qi.productId,
      quantity: qi.quantity,
      orderUnit: qi.selectedUnit,
    }));

    // Create the order (this handles transaction and stock verification/deduction)
    const order = await this.createOrder(userId, orderItems);

    // Update quotation status to CONVERTED
    await quotationRepository.updateStatus(quotationId, 'CONVERTED');

    return order;
  }

  async getOrderById(id: string): Promise<OrderDto | null> {
    return orderRepository.findById(id);
  }

  async listOrdersByUser(userId: string): Promise<OrderDto[]> {
    return orderRepository.listByUser(userId);
  }

  async listAllOrders(): Promise<OrderDto[]> {
    return orderRepository.listAll();
  }

  async updateOrderStatus(id: string, status: string): Promise<OrderDto> {
    const validStatuses = ['PENDING', 'APPROVED', 'CANCELLED'];
    if (!validStatuses.includes(status)) {
      throw new Error(`Invalid status "${status}". Allowed: ${validStatuses.join(', ')}`);
    }

    const order = await orderRepository.findById(id);
    if (!order) {
      throw new Error('Order not found.');
    }

    // If cancelling an already approved or pending order, restore stock
    if (status === 'CANCELLED' && order.status !== 'CANCELLED') {
      await prisma.$transaction(async (tx) => {
        if (order.items) {
          for (const item of order.items) {
            await tx.product.update({
              where: { id: item.productId },
              data: {
                stockQuantity: {
                  increment: item.convertedQuantity,
                },
              },
            });
          }
        }
      });
    }

    // If moving from cancelled to pending/approved, verify and deduct stock
    if (order.status === 'CANCELLED' && status !== 'CANCELLED') {
      await prisma.$transaction(async (tx) => {
        if (order.items) {
          for (const item of order.items) {
            const product = await tx.product.findUnique({ where: { id: item.productId } });
            if (!product) throw new Error(`Product ${item.productId} not found`);

            const available = product.stockQuantity.toNumber();
            if (item.convertedQuantity > available) {
              throw new Error(`Cannot reactivate order: insufficient stock for product "${product.name}".`);
            }

            await tx.product.update({
              where: { id: item.productId },
              data: {
                stockQuantity: {
                  decrement: item.convertedQuantity,
                },
              },
            });
          }
        }
      });
    }

    return orderRepository.updateStatus(id, status);
  }
}

export const orderService = new OrderService();
