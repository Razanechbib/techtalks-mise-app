const units: Record<string, {
  type: string;
  factor: number;
}> = {
  mg: { type: "mass", factor: 0.001 },
  g: { type: "mass", factor: 1 },
  kg: { type: "mass", factor: 1000 },
  ml: { type: "volume", factor: 1 },
  l: { type: "volume", factor: 1000 },
  piece: { type: "count", factor: 1 },
  pcs: { type: "count", factor: 1 },
};

export function convertQuantity(
  quantity: number,
  fromUnit: string,
  toUnit: string
): number {
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new Error("Invalid quantity");
  }

  const from = units[fromUnit.trim().toLowerCase()];
  const to = units[toUnit.trim().toLowerCase()];

  if (!from || !to || from.type !== to.type) {
    throw new Error("Incompatible units");
  }

  return (quantity * from.factor) / to.factor;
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

  if (!Number.isFinite(purchasePrice) || purchasePrice < 0) {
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
  if (ingredientCosts.some(
    cost => !Number.isFinite(cost) || cost < 0
  )) {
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