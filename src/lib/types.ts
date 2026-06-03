import { Role, DimensionType, OrderStatus } from "@prisma/client";
import { Decimal } from "@prisma/client/runtime/library";

// ─── Session extension ────────────────────────────────────────────────────────
declare module "next-auth" {
  interface User {
    role: string;
  }
  interface Session {
    user: {
      id: string;
      name: string;
      email: string;
      role: string;
    };
  }
}



// ─── Product types ────────────────────────────────────────────────────────────

export interface ProductRow {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  category: string | null;
  imageUrl: string | null;
  dimensionType: DimensionType;
  inventoryQty: Decimal;
  basePricePerUnit: Decimal;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductWithStats extends ProductRow {
  _count: {
    orderItems: number;
    quotationItems: number;
  };
}

// ─── Quotation types ──────────────────────────────────────────────────────────

export interface QuotationItemRow {
  id: string;
  quotationId: string;
  productId: string;
  product: Pick<ProductRow, "id" | "sku" | "name" | "dimensionType" | "imageUrl">;
  requestedUnit: string;
  requestedQty: Decimal;
  baseQty: Decimal;
  unitPrice: Decimal;
  lineTotal: Decimal;
  createdAt: Date;
}

export interface QuotationRow {
  id: string;
  sellerId: string;
  seller: { id: string; name: string; email: string };
  status: OrderStatus;
  notes: string | null;
  totalAmount: Decimal;
  createdAt: Date;
  updatedAt: Date;
  items: QuotationItemRow[];
}

// ─── Order types ──────────────────────────────────────────────────────────────

export interface OrderItemRow {
  id: string;
  orderId: string;
  productId: string;
  product: Pick<ProductRow, "id" | "sku" | "name" | "dimensionType" | "imageUrl">;
  requestedUnit: string;
  requestedQty: Decimal;
  baseQty: Decimal;
  unitPrice: Decimal;
  lineTotal: Decimal;
  createdAt: Date;
}

export interface OrderRow {
  id: string;
  quotationId: string;
  sellerId: string;
  seller: { id: string; name: string; email: string };
  status: OrderStatus;
  notes: string | null;
  totalAmount: Decimal;
  approvedAt: Date | null;
  rejectedAt: Date | null;
  fulfilledAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  items: OrderItemRow[];
}

// ─── Dashboard stats ──────────────────────────────────────────────────────────

export interface AdminDashboardStats {
  totalProducts: number;
  activeProducts: number;
  totalInventoryValue: number;
  pendingOrders: number;
  totalRevenue: number;
  recentOrders: OrderRow[];
}

export interface SellerDashboardStats {
  activeOrders: number;
  pendingQuotations: number;
  recentQuotations: QuotationRow[];
}

// ─── Cart types (client-side only) ───────────────────────────────────────────

export interface CartItem {
  product: ProductRow;
  requestedUnit: string;
  requestedQty: string;
  baseQty: number;
  unitPrice: number;
  lineTotal: number;
}

// ─── Server Action response ───────────────────────────────────────────────────

export interface ActionResult<T = undefined> {
  success: boolean;
  data?: T;
  error?: string;
  fieldErrors?: Record<string, string[]>;
}

// ─── Re-exports ───────────────────────────────────────────────────────────────

export { Role, DimensionType, OrderStatus };
