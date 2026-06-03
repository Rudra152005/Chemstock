import { DimensionType } from "@prisma/client";

// ─── Unit Definitions ────────────────────────────────────────────────────────

export type WeightUnit = "g" | "kg";
export type VolumeUnit = "mL" | "L";
export type CountUnit = "unit";
export type SupportedUnit = WeightUnit | VolumeUnit | CountUnit;

export interface UnitOption {
  value: SupportedUnit;
  label: string;
  shortLabel: string;
}

// ─── Conversion Factors → to base unit ───────────────────────────────────────
// Base units: grams (WEIGHT), milliliters (VOLUME), units (COUNT)

export const CONVERSION_TO_BASE: Record<SupportedUnit, number> = {
  // WEIGHT → grams
  g: 1,
  kg: 1000,
  // VOLUME → milliliters
  mL: 1,
  L: 1000,
  // COUNT → units
  unit: 1,
};

// ─── Units per dimension ─────────────────────────────────────────────────────

export const UNITS_BY_DIMENSION: Record<DimensionType, UnitOption[]> = {
  WEIGHT: [
    { value: "g", label: "Grams", shortLabel: "g" },
    { value: "kg", label: "Kilograms", shortLabel: "kg" },
  ],
  VOLUME: [
    { value: "mL", label: "Milliliters", shortLabel: "mL" },
    { value: "L", label: "Liters", shortLabel: "L" },
  ],
  COUNT: [{ value: "unit", label: "Units", shortLabel: "unit" }],
};

export const BASE_UNIT_LABEL: Record<DimensionType, string> = {
  WEIGHT: "g",
  VOLUME: "mL",
  COUNT: "unit",
};

// ─── Conversion Utilities ─────────────────────────────────────────────────────

/**
 * Convert a quantity from any supported unit to the base unit.
 * Weight  → grams
 * Volume  → milliliters
 * Count   → units
 */
export function toBaseUnit(qty: number, unit: SupportedUnit): number {
  const factor = CONVERSION_TO_BASE[unit];
  if (factor === undefined) {
    throw new Error(`Unknown unit: ${unit}`);
  }
  return qty * factor;
}

/**
 * Convert a quantity from the base unit to any supported display unit.
 */
export function fromBaseUnit(baseQty: number, unit: SupportedUnit): number {
  const factor = CONVERSION_TO_BASE[unit];
  if (factor === undefined) {
    throw new Error(`Unknown unit: ${unit}`);
  }
  return baseQty / factor;
}

/**
 * Format a quantity for display with up to 8 significant decimal places.
 */
export function formatQty(qty: number, unit: SupportedUnit): string {
  const rounded = parseFloat(qty.toPrecision(8));
  return `${rounded.toLocaleString("en-IN")} ${unit}`;
}

/**
 * Get the available display units for a given dimension type.
 */
export function getUnitsForDimension(dim: DimensionType): UnitOption[] {
  return UNITS_BY_DIMENSION[dim];
}

/**
 * Get the base unit label for a dimension.
 */
export function getBaseUnitLabel(dim: DimensionType): string {
  return BASE_UNIT_LABEL[dim];
}

/**
 * Returns true if a unit is valid for the given dimension.
 */
export function isUnitValidForDimension(
  unit: string,
  dim: DimensionType
): boolean {
  return UNITS_BY_DIMENSION[dim].some((u) => u.value === unit);
}

/**
 * Convert a Prisma Decimal string to a display number.
 * Prisma returns Decimal objects whose .toString() is exact.
 */
export function decimalToNumber(value: { toString(): string }): number {
  return parseFloat(value.toString());
}
