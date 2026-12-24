import { NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { ApiError, handleApiError } from "@/lib/api-error";
import {
  calculateIngredientCost,
  calculateRecipeCost,
  calculateCostPerPortion,
} from "@/lib/recipe-costing";

type Context = {
  params: Promise<{ id: string }>;
};

export async function GET(
  request: Request,
  { params }: Context
) {
  try {
    const session = await auth();

    if (!session?.user) {
      throw new ApiError(401, "Unauthorized");
    }

    const { id } = await params;

    const recipe = await prisma.recipe.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            ingredient: {
              include: {
                suppliers: true,
              },
            },
          },
        },
      },
    });

    if (!recipe) {
      throw new ApiError(404, "Recipe not found");
    }

    const breakdown = recipe.items.map((item) => {
      const prices = item.ingredient.suppliers;

      if (prices.length === 0) {
        throw new ApiError(
          422,
          `Missing price for ${item.ingredient.name}`
        );
      }

      const options = prices.flatMap((price) => {
        try {
          return [{
            supplierId: price.supplierId,
            cost: calculateIngredientCost(
              Number(item.quantity),
              item.unit,
              Number(price.purchasePrice),
              Number(price.packSize),
              price.packUnit
            ),
          }];
        } catch {
          return [];
        }
      });

      if (options.length === 0) {
        throw new ApiError(
          422,
          `No compatible price for ${item.ingredient.name}`
        );
      }

      const best = options.reduce((a, b) =>
        a.cost <= b.cost ? a : b
      );

      return {
        ingredient: item.ingredient.name,
        quantity: Number(item.quantity),
        unit: item.unit,
        supplierId: best.supplierId,
        cost: best.cost,
      };
    });

    const totalCost = calculateRecipeCost(
      breakdown.map((item) => item.cost)
    );

    const costPerPortion = calculateCostPerPortion(
      totalCost,
      recipe.yield
    );

    return NextResponse.json({
      success: true,
      data: {
        recipeId: recipe.id,
        name: recipe.name,
        yield: recipe.yield,
        breakdown,
        totalCost,
        costPerPortion,
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}