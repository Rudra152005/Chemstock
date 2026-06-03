import { SupportedUnit, toBaseUnit } from "./units";

// ─── Pricing Utilities ────────────────────────────────────────────────────────
// All calculations use JavaScript's native number type for UI preview only.
// The authoritative values are stored as NUMERIC(30,8) in PostgreSQL via Prisma.

/**
 * Calculate the line total for an order item.
 *
 * @param requestedQty - The quantity the user entered (in requestedUnit)
 * @param requestedUnit - The unit the user selected (e.g. "kg")
 * @param basePricePerUnit - Price per 1 base unit in INR (e.g. price per gram)
 * @returns { baseQty, lineTotal } — both as plain numbers for UI preview
 */
export function calculateLineTotal(
  requestedQty: number,
  requestedUnit: SupportedUnit,
  basePricePerUnit: number
): { baseQty: number; lineTotal: number } {
  const baseQty = toBaseUnit(requestedQty, requestedUnit);
  const lineTotal = baseQty * basePricePerUnit;
  return { baseQty, lineTotal };
}

/**
 * Sum all line totals into a grand total.
 */
export function calculateGrandTotal(lineTotals: number[]): number {
  return lineTotals.reduce((sum, t) => sum + t, 0);
}

// ─── INR Formatting ──────────────────────────────────────────────────────────

const INR_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const INR_PRECISE_FORMATTER = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 8,
});

/**
 * Format a number as INR currency (₹1,23,456.78).
 */
export function formatINR(amount: number): string {
  return INR_FORMATTER.format(amount);
}

/**
 * Format a per-unit price with higher precision (for small per-gram prices).
 */
export function formatINRPrecise(amount: number): string {
  return INR_PRECISE_FORMATTER.format(amount);
}

/**
 * Convert a Prisma Decimal (returned as object with toString) to number.
 */
export function prismaDecimalToNumber(d: { toString(): string }): number {
  return parseFloat(d.toString());
}

/**
 * Round a number to N decimal places (for display, not storage).
 */
export function roundTo(value: number, decimals: number): number {
  return Math.round(value * Math.pow(10, decimals)) / Math.pow(10, decimals);
}
