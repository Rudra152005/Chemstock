import { productRepository, ProductDto, ListProductsParams } from '@/repositories/productRepository';

export class ProductService {
  async listProducts(params: ListProductsParams): Promise<{ products: ProductDto[]; total: number }> {
    return productRepository.list(params);
  }

  async getProductById(id: string): Promise<ProductDto | null> {
    return productRepository.findById(id);
  }

  async getProductBySku(sku: string): Promise<ProductDto | null> {
    return productRepository.findBySku(sku);
  }

  async createProduct(data: Omit<ProductDto, 'id' | 'createdAt' | 'updatedAt'>): Promise<ProductDto> {
    // Check if SKU is unique
    const existing = await productRepository.findBySku(data.sku);
    if (existing) {
      throw new Error(`Product with SKU "${data.sku}" already exists.`);
    }

    if (data.basePrice <= 0) {
      throw new Error('Base price must be greater than zero.');
    }

    if (data.stockQuantity < 0) {
      throw new Error('Stock quantity cannot be negative.');
    }

    return productRepository.create(data);
  }

  async updateProduct(id: string, data: Partial<Omit<ProductDto, 'id' | 'createdAt' | 'updatedAt'>>): Promise<ProductDto> {
    const existing = await productRepository.findById(id);
    if (!existing) {
      throw new Error('Product not found.');
    }

    if (data.sku && data.sku !== existing.sku) {
      const existingSku = await productRepository.findBySku(data.sku);
      if (existingSku) {
        throw new Error(`Product with SKU "${data.sku}" already exists.`);
      }
    }

    if (data.basePrice !== undefined && data.basePrice <= 0) {
      throw new Error('Base price must be greater than zero.');
    }

    if (data.stockQuantity !== undefined && data.stockQuantity < 0) {
      throw new Error('Stock quantity cannot be negative.');
    }

    return productRepository.update(id, data);
  }

  async deleteProduct(id: string): Promise<void> {
    const existing = await productRepository.findById(id);
    if (!existing) {
      throw new Error('Product not found.');
    }
    return productRepository.delete(id);
  }

  async getCategories(): Promise<string[]> {
    return productRepository.getCategories();
  }
}

export const productService = new ProductService();
