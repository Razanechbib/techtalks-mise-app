
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const recipes = await prisma.recipe.findMany({
      include: {
        items: {
          include: {
            ingredient: true,
            subRecipe: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(recipes);
  } catch (error) {
    console.error("GET recipes:", error);
    return NextResponse.json(
      { error: "Failed to fetch recipes" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      name,
      description,
      yield: recipeYield,
      yieldUnit,
      sellingPrice,
      items,
    } = body;

    const parsedYield = Number(recipeYield);

    const parsedSellingPrice =
      sellingPrice === "" ||
      sellingPrice === null ||
      sellingPrice === undefined
        ? null
        : Number(sellingPrice);

    if (
      !name?.trim() ||
      !Number.isFinite(parsedYield) ||
      parsedYield <= 0 ||
      !yieldUnit?.trim() ||
      (
        parsedSellingPrice !== null &&
        (
          !Number.isFinite(parsedSellingPrice) ||
          parsedSellingPrice <= 0
        )
      ) ||
      !Array.isArray(items) ||
      items.length === 0
    ) {
      return NextResponse.json(
        { error: "Invalid recipe data" },
        { status: 400 }
      );
    }

    const preparedItems = [];

    for (const item of items) {
      const quantity = Number(item.quantity);
      const unit = String(item.unit ?? "").trim();

      const hasIngredient = Boolean(item.ingredientId);
      const hasSubRecipe = Boolean(item.subRecipeId);

      if (
        hasIngredient === hasSubRecipe ||
        !Number.isFinite(quantity) ||
        quantity <= 0 ||
        !unit
      ) {
        return NextResponse.json(
          { error: "Each item must contain exactly one ingredient or sub-recipe, with a valid quantity and unit." },
          { status: 400 }
        );
      }

      if (hasIngredient) {
        const ingredient = await prisma.ingredient.findUnique({
          where: { id: item.ingredientId },
          select: { id: true },
        });

        if (!ingredient) {
          return NextResponse.json(
            { error: "Ingredient not found" },
            { status: 404 }
          );
        }
      }

      if (hasSubRecipe) {
        const subRecipe = await prisma.recipe.findUnique({
          where: { id: item.subRecipeId },
          select: { id: true },
        });

        if (!subRecipe) {
          return NextResponse.json(
            { error: "Sub-recipe not found" },
            { status: 404 }
          );
        }
      }

      preparedItems.push({
        ingredientId: hasIngredient ? item.ingredientId : null,
        subRecipeId: hasSubRecipe ? item.subRecipeId : null,
        quantity,
        unit,
      });
    }

    const recipe = await prisma.recipe.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        yield: parsedYield,
        yieldUnit: yieldUnit.trim(),
        sellingPrice: parsedSellingPrice,
        items: {
          create: preparedItems,
        },
      },
      include: {
        items: {
          include: {
            ingredient: true,
            subRecipe: true,
          },
        },
      },
    });

    return NextResponse.json(recipe, { status: 201 });

  } catch (error) {
    console.error("POST recipes:", error);

    return NextResponse.json(
      { error: "Failed to create recipe" },
      { status: 500 }
    );
  }
}
