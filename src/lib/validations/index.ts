import { z } from "zod";
import { DimensionType } from "@prisma/client";

// ─── Product Validation ───────────────────────────────────────────────────────

export const productSchema = z.object({
  sku: z
    .string()
    .min(3, "SKU must be at least 3 characters")
    .max(50)
    .regex(/^[A-Z0-9-]+$/, "SKU must be uppercase alphanumeric with dashes"),
  name: z.string().min(2, "Name is required").max(200),
  description: z.string().max(2000).optional().or(z.literal("")),
  category: z.string().max(100).optional().or(z.literal("")),
  imageUrl: z.string().url("Must be a valid URL").optional().or(z.literal("")),
  dimensionType: z.nativeEnum(DimensionType),
  inventoryQty: z
    .string()
    .regex(/^\d+(\.\d{1,8})?$/, "Must be a positive number with up to 8 decimal places")
    .refine((v) => parseFloat(v) >= 0, "Quantity cannot be negative"),
  basePricePerUnit: z
    .string()
    .regex(/^\d+(\.\d{1,8})?$/, "Must be a positive number with up to 8 decimal places")
    .refine((v) => parseFloat(v) > 0, "Price must be greater than 0"),
  isActive: z.boolean().default(true),
});

export type ProductFormValues = z.infer<typeof productSchema>;

export const productUpdateSchema = productSchema.partial().extend({
  id: z.string().cuid(),
});

// ─── Quotation Validation ─────────────────────────────────────────────────────

export const quotationItemSchema = z.object({
  productId: z.string().cuid("Invalid product"),
  requestedUnit: z.string().min(1, "Unit is required"),
  requestedQty: z
    .string()
    .regex(/^\d+(\.\d{1,8})?$/, "Must be a positive number")
    .refine((v) => parseFloat(v) > 0, "Quantity must be greater than 0"),
});

export const quotationSchema = z.object({
  notes: z.string().max(1000).optional().or(z.literal("")),
  items: z
    .array(quotationItemSchema)
    .min(1, "At least one product is required"),
});

export type QuotationFormValues = z.infer<typeof quotationSchema>;

// ─── Order Action Validation ──────────────────────────────────────────────────

export const orderActionSchema = z.object({
  orderId: z.string().cuid(),
  action: z.enum(["APPROVED", "REJECTED", "FULFILLED", "CANCELLED"]),
  notes: z.string().max(500).optional(),
});

export type OrderActionValues = z.infer<typeof orderActionSchema>;

// ─── Inventory Adjustment ─────────────────────────────────────────────────────

export const inventoryAdjustSchema = z.object({
  productId: z.string().cuid(),
  delta: z
    .string()
    .regex(/^-?\d+(\.\d{1,8})?$/, "Must be a valid number"),
  reason: z.string().max(500).optional(),
});
