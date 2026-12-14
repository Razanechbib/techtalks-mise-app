
import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

type Context = {
  params: Promise<{ id: string }>;
};

type UnitType = "weight" | "volume" | "count";

type UnitDefinition = {
  type: UnitType;
  factor: number;
};

type NormalizedUnit = {
  type: UnitType;
  value: number;
};

type IngredientPrice = {
  unitPrice: number;
  unit: string;
  purchaseDate: Date;
};

type CostDetail = {
  type: "ingredient" | "sub-recipe";
  name: string;
  quantity: number;
  unit: string;
  totalCost: number;
  purchaseUnit?: string;
  unitPrice?: number;
  breakdown?: CostDetail[];
};

const UNIT_MAP: Record<string, UnitDefinition> = {
  kg: { type: "weight", factor: 1000 },
  kilogram: { type: "weight", factor: 1000 },
  kilograms: { type: "weight", factor: 1000 },
  g: { type: "weight", factor: 1 },
  gram: { type: "weight", factor: 1 },
  grams: { type: "weight", factor: 1 },

  l: { type: "volume", factor: 1000 },
  liter: { type: "volume", factor: 1000 },
  liters: { type: "volume", factor: 1000 },
  litre: { type: "volume", factor: 1000 },
  ml: { type: "volume", factor: 1 },
  milliliter: { type: "volume", factor: 1 },
  milliliters: { type: "volume", factor: 1 },

  piece: { type: "count", factor: 1 },
  pieces: { type: "count", factor: 1 },
  pc: { type: "count", factor: 1 },
  pcs: { type: "count", factor: 1 },
  unit: { type: "count", factor: 1 },
  units: { type: "count", factor: 1 },
};

function normalizeUnit(
  quantity: number,
  unit: string
): NormalizedUnit {
  const normalizedName = unit.trim().toLowerCase();
  const definition = UNIT_MAP[normalizedName];

  if (!definition) {
    throw new Error(`Unsupported unit: ${unit}`);
  }

  return {
    type: definition.type,
    value: quantity * definition.factor,
  };
}

function convertQuantity(
  quantity: number,
  fromUnit: string,
  toUnit: string
): number {
  const from = normalizeUnit(quantity, fromUnit);
  const to = normalizeUnit(1, toUnit);

  if (from.type !== to.type) {
    throw new Error(
      `Incompatible units: ${fromUnit} and ${toUnit}`
    );
  }

  return from.value / to.value;
}

function roundCost(value: number, decimals = 4): number {
  return Number(value.toFixed(decimals));
}

function validatePositive(value: number, label: string) {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`${label} must be greater than zero`);
  }
}

export async function GET(
  _request: Request,
  { params }: Context
) {
  try {
    const { id } = await params;

    // Load the requested recipe.
    const rootRecipe = await prisma.recipe.findUnique({
      where: { id },
      select: {
        id: true,
        sellingPrice: true,
      },
    });

    if (!rootRecipe) {
      return NextResponse.json(
        { error: "Recipe not found" },
        { status: 404 }
      );
    }

    // Load purchases from newest to oldest.
    const purchases = await prisma.purchase.findMany({
      include: {
        items: true,
      },
      orderBy: [
        { purchaseDate: "desc" },
        { createdAt: "desc" },
      ],
    });

    // Get the latest purchase price for each ingredient.
    const latestPrices = new Map<string, IngredientPrice>();

    for (const purchase of purchases) {
      for (const item of purchase.items) {
        if (!latestPrices.has(item.ingredientId)) {
          latestPrices.set(item.ingredientId, {
            unitPrice: Number(item.unitPrice),
            unit: item.unit,
            purchaseDate: purchase.purchaseDate,
          });
        }
      }
    }

    // Detect circular sub-recipe dependencies.
    const visiting = new Set<string>();

    async function calculateRecipe(recipeId: string): Promise<{
      id: string;
      name: string;
      yield: number;
      yieldUnit: string;
      totalCost: number;
      costPerYield: number;
      items: CostDetail[];
    }> {
      if (visiting.has(recipeId)) {
        throw new Error(
          `Circular sub-recipe dependency detected: ${recipeId}`
        );
      }

      visiting.add(recipeId);

      try {
        const recipe = await prisma.recipe.findUnique({
          where: { id: recipeId },
          include: {
            items: {
              include: {
                ingredient: true,
                subRecipe: true,
              },
            },
          },
        });

        if (!recipe) {
          throw new Error(`Recipe not found: ${recipeId}`);
        }

        const recipeYield = Number(recipe.yield);

        validatePositive(recipeYield, "Recipe yield");

        const details: CostDetail[] = [];

        for (const item of recipe.items) {
          const quantity = Number(item.quantity);

          validatePositive(quantity, "Ingredient quantity");

          // INGREDIENT COST
          if (item.ingredientId && item.ingredient) {
            const price = latestPrices.get(item.ingredientId);

            if (!price) {
              throw new Error(
                `Missing purchase price for ${item.ingredient.name}`
              );
            }

            if (
              !Number.isFinite(price.unitPrice) ||
              price.unitPrice < 0
            ) {
              throw new Error(
                `Invalid purchase price for ${item.ingredient.name}`
              );
            }

            const recipeQuantity = normalizeUnit(
              quantity,
              item.unit
            );

            const purchaseQuantity = normalizeUnit(
              1,
              price.unit
            );

            if (recipeQuantity.type !== purchaseQuantity.type) {
              throw new Error(
                `Incompatible units for ${item.ingredient.name}: ` +
                `${item.unit} and ${price.unit}`
              );
            }

            const purchaseUnitsUsed =
              recipeQuantity.value / purchaseQuantity.value;

            const totalCost =
              purchaseUnitsUsed * price.unitPrice;

            details.push({
              type: "ingredient",
              name: item.ingredient.name,
              quantity,
              unit: item.unit,
              purchaseUnit: price.unit,
              unitPrice: price.unitPrice,
              totalCost: roundCost(totalCost),
            });

          // SUB-RECIPE COST
          } else if (item.subRecipeId && item.subRecipe) {
            const sub = await calculateRecipe(
              item.subRecipeId
            );

            const usedYield = convertQuantity(
              quantity,
              item.unit,
              sub.yieldUnit
            );

            const costPerYield =
              sub.totalCost / sub.yield;

            const totalCost =
              usedYield * costPerYield;

            details.push({
              type: "sub-recipe",
              name: sub.name,
              quantity,
              unit: item.unit,
              totalCost: roundCost(totalCost),
              breakdown: sub.items,
            });

          } else {
            throw new Error(
              `Invalid recipe item in recipe: ${recipe.name}`
            );
          }
        }

        // TOTAL RECIPE COST
        const totalCost = roundCost(
          details.reduce(
            (sum, item) => sum + item.totalCost,
            0
          ),
          2
        );

        const costPerYield = roundCost(
          totalCost / recipeYield,
          4
        );

        return {
          id: recipe.id,
          name: recipe.name,
          yield: recipeYield,
          yieldUnit: recipe.yieldUnit,
          totalCost,
          costPerYield,
          items: details,
        };

      } finally {
        visiting.delete(recipeId);
      }
    }

    // Calculate recipe cost.
    const result = await calculateRecipe(id);

    // Get or create application settings.
    const settings = await prisma.appSettings.upsert({
      where: { id: "default" },
      update: {},
      create: {
        id: "default",
        foodCostThreshold: 35,
      },
    });

    // Calculate food cost percentage.
    const sellingPrice = rootRecipe.sellingPrice !== null
      ? Number(rootRecipe.sellingPrice)
      : null;

    const foodCostPercentage =
      sellingPrice !== null && sellingPrice > 0
        ? Number(
            (
              (result.costPerYield / sellingPrice) * 100
            ).toFixed(2)
          )
        : null;

    const threshold = Number(settings.foodCostThreshold);

    // Check the previous cost history.
    const previousHistory =
      await prisma.recipeCostHistory.findFirst({
        where: { recipeId: id },
        orderBy: { recordedAt: "desc" },
      });

    const hasChanged =
      !previousHistory ||
      Number(previousHistory.totalCost) !== result.totalCost ||
      Number(previousHistory.costPerYield) !== result.costPerYield ||
      (previousHistory.sellingPrice === null
        ? null
        : Number(previousHistory.sellingPrice)) !== sellingPrice ||
      (previousHistory.foodCostPercentage === null
        ? null
        : Number(previousHistory.foodCostPercentage)) !== foodCostPercentage;

    // Save history only when values change.
    if (hasChanged) {
      await prisma.recipeCostHistory.create({
        data: {
          recipeId: id,
          totalCost: result.totalCost,
          costPerYield: result.costPerYield,
          sellingPrice,
          foodCostPercentage,
        },
      });
    }

    // Check for an existing active alert.
    const activeAlert = await prisma.foodCostAlert.findFirst({
      where: {
        recipeId: id,
        resolvedAt: null,
      },
    });

    // Create or resolve food cost alert.
    if (
      foodCostPercentage !== null &&
      foodCostPercentage > threshold
    ) {
      if (!activeAlert) {
        await prisma.foodCostAlert.create({
          data: {
            recipeId: id,
            foodCostPercentage,
            threshold,
            message: `Food cost exceeded the ${threshold}% threshold.`,
          },
        });
      } else if (
        Number(activeAlert.foodCostPercentage) !== foodCostPercentage
      ) {
        await prisma.foodCostAlert.update({
          where: { id: activeAlert.id },
          data: {
            foodCostPercentage,
            threshold,
            message: `Food cost exceeded the ${threshold}% threshold.`,
          },
        });
      }
    } else if (activeAlert) {
      await prisma.foodCostAlert.update({
        where: { id: activeAlert.id },
        data: {
          resolvedAt: new Date(),
        },
      });
    }

    return NextResponse.json({
      ...result,
      sellingPrice,
      foodCostPercentage,
      foodCostThreshold: threshold,
    });

  } catch (error) {
    console.error("Recipe costing error:", error);

    const message =
      error instanceof Error
        ? error.message
        : "Failed to calculate recipe cost";

    const status =
      message.includes("Recipe not found") ? 404 : 400;

    return NextResponse.json(
      { error: message },
      { status }
    );
  }
}
