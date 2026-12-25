import { convertQuantity } from "@/lib/recipe-costing";

export type SaleInput = {
  quantity: number;
  recipe: {
    yield: number;
    items: {
      ingredientId: string;
      quantity: number;
      unit: string;
      ingredient: {
        name: string;
        unit: string;
      };
    }[];
  };
};

export type IngredientUsage = {
  ingredientId: string;
  ingredientName: string;
  quantity: number;
  unit: string;
};

export function calculateTheoreticalUsage(
  sales: SaleInput[]
): IngredientUsage[] {
  const usage = new Map<string, IngredientUsage>();

  for (const sale of sales) {
    if (
      !Number.isInteger(sale.quantity) ||
      sale.quantity <= 0
    ) {
      throw new Error("Invalid sales quantity");
    }

    if (
      !Number.isInteger(sale.recipe.yield) ||
      sale.recipe.yield <= 0
    ) {
      throw new Error("Invalid recipe yield");
    }

    const multiplier = sale.quantity / sale.recipe.yield;

    for (const item of sale.recipe.items) {
      const convertedQuantity = convertQuantity(
        item.quantity,
        item.unit,
        item.ingredient.unit
      );

      const consumedQuantity =
        convertedQuantity * multiplier;

      const existing = usage.get(item.ingredientId);

      const total =
        (existing?.quantity ?? 0) + consumedQuantity;

      if (!Number.isFinite(total)) {
        throw new Error("Invalid theoretical usage");
      }

      usage.set(item.ingredientId, {
        ingredientId: item.ingredientId,
        ingredientName: item.ingredient.name,
        quantity: total,
        unit: item.ingredient.unit,
      });
    }
  }

  return Array.from(usage.values());
}
