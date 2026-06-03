import { calculateTotalPrice, areUnitsCompatible } from '@/lib/utils/unitConverter';
import { productRepository } from '@/repositories/productRepository';
import { quotationRepository, QuotationDto, QuotationItemDto } from '@/repositories/quotationRepository';

export class QuotationService {
  async calculateQuotationItem(
    productId: string,
    quantity: number,
    selectedUnit: string
  ): Promise<Omit<QuotationItemDto, 'id' | 'quotationId'>> {
    const product = await productRepository.findById(productId);
    if (!product) {
      throw new Error(`Product with ID ${productId} not found.`);
    }

    if (!areUnitsCompatible(product.baseUnit, selectedUnit)) {
      throw new Error(
        `Incompatible units: Product "${product.name}" has base unit "${product.baseUnit}", but you selected "${selectedUnit}".`
      );
    }

    if (quantity <= 0) {
      throw new Error('Quantity must be greater than zero.');
    }

    const calc = calculateTotalPrice(product.basePrice, product.baseUnit, quantity, selectedUnit);

    return {
      productId,
      productName: product.name,
      productSku: product.sku,
      quantity,
      selectedUnit,
      convertedQuantity: calc.convertedQuantity,
      unitPrice: calc.unitPrice,
      totalPrice: calc.totalPrice,
    };
  }

  async createQuotation(
    userId: string,
    items: { productId: string; quantity: number; selectedUnit: string }[]
  ): Promise<QuotationDto> {
    if (!items || items.length === 0) {
      throw new Error('Quotation must contain at least one item.');
    }

    const calculatedItems = [];
    let totalAmount = 0;

    for (const item of items) {
      const calcItem = await this.calculateQuotationItem(item.productId, item.quantity, item.selectedUnit);
      calculatedItems.push(calcItem);
      totalAmount += calcItem.totalPrice;
    }

    return quotationRepository.create(userId, totalAmount, calculatedItems);
  }

  async getQuotationById(id: string): Promise<QuotationDto | null> {
    return quotationRepository.findById(id);
  }

  async listQuotationsByUser(userId: string): Promise<QuotationDto[]> {
    return quotationRepository.listByUser(userId);
  }

  async listAllQuotations(): Promise<QuotationDto[]> {
    return quotationRepository.listAll();
  }
}

export const quotationService = new QuotationService();
