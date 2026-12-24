import {
  convertUnit,
  areUnitsCompatible,
} from "@/lib/unitConversion";

function normalizeUnit(unit: string): string {
  const normalized = unit.trim().toLowerCase();
  return normalized === "l" ? "L" : normalized;
}

export function convertQuantity(
  quantity: number,
  fromUnit: string,
  toUnit: string
): number {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error("Invalid quantity");
  }

  const from = normalizeUnit(fromUnit);
  const to = normalizeUnit(toUnit);

  if (!areUnitsCompatible(from, to)) {
    throw new Error("Incompatible units");
  }

  return convertUnit(quantity, from, to);
}

export function calculateIngredientCost(
  quantity: number,
  unit: string,
  purchasePrice: number,
  packSize: number,
  packUnit: string
): number {
  if (!Number.isFinite(packSize) || packSize <= 0) {
    throw new Error("Invalid pack size");
  }

  if (
    !Number.isFinite(purchasePrice) ||
    purchasePrice < 0
  ) {
    throw new Error("Invalid purchase price");
  }

  const convertedQuantity = convertQuantity(
    quantity,
    unit,
    packUnit
  );

  return (convertedQuantity / packSize) * purchasePrice;
}

export function calculateRecipeCost(
  ingredientCosts: number[]
): number {
  if (
    ingredientCosts.some(
      (cost) => !Number.isFinite(cost) || cost < 0
    )
  ) {
    throw new Error("Invalid ingredient cost");
  }

  return ingredientCosts.reduce(
    (total, cost) => total + cost,
    0
  );
}

export function calculateCostPerPortion(
  totalCost: number,
  recipeYield: number
): number {
  if (!Number.isInteger(recipeYield) || recipeYield <= 0) {
    throw new Error("Invalid recipe yield");
  }

  if (!Number.isFinite(totalCost) || totalCost < 0) {
    throw new Error("Invalid total cost");
  }

  return totalCost / recipeYield;
}