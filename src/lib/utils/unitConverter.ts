/**
 * Reusable Unit Conversion System for Chemstock
 * 
 * Storage Strategy:
 * - Weight: Stored in grams (g)
 * - Volume: Stored in milliliters (mL)
 * - Count: Stored in items (item)
 */

export type UnitType = 'WEIGHT' | 'VOLUME' | 'COUNT' | 'UNKNOWN';

export const UNIT_TYPES: Record<string, UnitType> = {
  g: 'WEIGHT',
  kg: 'WEIGHT',
  mL: 'VOLUME',
  L: 'VOLUME',
  item: 'COUNT',
};

/**
 * Returns the unit type for a given unit string
 */
export function getUnitType(unit: string): UnitType {
  return UNIT_TYPES[unit] || 'UNKNOWN';
}

/**
 * Returns list of compatible units for a given base unit
 */
export function getValidUnits(baseUnit: string): string[] {
  const type = getUnitType(baseUnit);
  switch (type) {
    case 'WEIGHT':
      return ['g', 'kg'];
    case 'VOLUME':
      return ['mL', 'L'];
    case 'COUNT':
      return ['item'];
    default:
      return [baseUnit];
  }
}

/**
 * Verifies if target unit is compatible with base unit
 */
export function areUnitsCompatible(baseUnit: string, targetUnit: string): boolean {
  return getUnitType(baseUnit) === getUnitType(targetUnit) && getUnitType(baseUnit) !== 'UNKNOWN';
}

/**
 * Converts a quantity in any unit to the base storage unit
 * (e.g. 2 kg -> 2000 g, 1.5 L -> 1500 mL)
 */
export function convertToBaseUnit(quantity: number, fromUnit: string): number {
  const unit = fromUnit.toLowerCase();
  switch (unit) {
    case 'kg':
      return quantity * 1000;
    case 'l':
      return quantity * 1000;
    case 'g':
    case 'ml':
    case 'item':
      return quantity;
    default:
      return quantity;
  }
}

/**
 * Converts a quantity in base storage unit to a target unit
 * (e.g. 2000 g -> 2 kg, 1500 mL -> 1.5 L)
 */
export function convertFromBaseUnit(quantity: number, toUnit: string): number {
  const unit = toUnit.toLowerCase();
  switch (unit) {
    case 'kg':
      return quantity / 1000;
    case 'l':
      return quantity / 1000;
    case 'g':
    case 'ml':
    case 'item':
      return quantity;
    default:
      return quantity;
  }
}

/**
 * Calculates the unit price for a target unit based on base unit price
 * (e.g. if price is ₹0.5/g, price/kg = ₹0.5 * 1000 = ₹500/kg)
 */
export function getPriceForUnit(basePricePerBaseUnit: number, baseUnit: string, targetUnit: string): number {
  if (!areUnitsCompatible(baseUnit, targetUnit)) {
    throw new Error(`Incompatible units: cannot convert price from base ${baseUnit} to ${targetUnit}`);
  }

  const baseType = baseUnit.toLowerCase();
  const targetType = targetUnit.toLowerCase();

  // If already in the same unit
  if (baseType === targetType) {
    return basePricePerBaseUnit;
  }

  // Weight conversions
  if (baseType === 'g' && targetType === 'kg') {
    return basePricePerBaseUnit * 1000;
  }
  if (baseType === 'kg' && targetType === 'g') {
    return basePricePerBaseUnit / 1000;
  }

  // Volume conversions
  if (baseType === 'ml' && targetType === 'l') {
    return basePricePerBaseUnit * 1000;
  }
  if (baseType === 'l' && targetType === 'ml') {
    return basePricePerBaseUnit / 1000;
  }

  return basePricePerBaseUnit;
}

/**
 * Calculates total price for a product order/quotation item
 * basePrice: price per base unit (e.g. ₹0.5/g)
 * quantity: quantity in selected unit (e.g. 2)
 * selectedUnit: unit selected (e.g. "kg")
 * baseUnit: storage unit (e.g. "g")
 */
export function calculateTotalPrice(
  basePricePerBaseUnit: number,
  baseUnit: string,
  quantity: number,
  selectedUnit: string
): {
  convertedQuantity: number;
  unitPrice: number;
  totalPrice: number;
} {
  const convertedQuantity = convertToBaseUnit(quantity, selectedUnit);
  const unitPrice = getPriceForUnit(basePricePerBaseUnit, baseUnit, selectedUnit);
  const totalPrice = quantity * unitPrice;

  return {
    convertedQuantity,
    unitPrice,
    totalPrice,
  };
}
