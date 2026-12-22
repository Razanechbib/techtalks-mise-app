import { NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { recipeSchema } from "@/lib/validation";
import { ApiError, handleApiError } from "@/lib/api-error";
import { convertQuantity } from "@/lib/recipe-costing";

export async function GET() {
  try {
    const session = await auth();

    if (!session?.user) {
      throw new ApiError(401, "Unauthorized");
    }

    const recipes = await prisma.recipe.findMany({
      include: {
        items: {
          include: {
            ingredient: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      data: recipes,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await auth();

    if (!session?.user) {
      throw new ApiError(401, "Unauthorized");
    }

    const body = await request.json();
    const data = recipeSchema.parse(body);

    const ingredients = await prisma.ingredient.findMany({
      where: {
        id: {
          in: data.items.map((item) => item.ingredientId),
        },
      },
      select: {
        id: true,
        unit: true,
      },
    });

    if (ingredients.length !== data.items.length) {
      throw new ApiError(400, "Invalid ingredient");
    }

    for (const item of data.items) {
      const ingredient = ingredients.find(
        (i) => i.id === item.ingredientId
      );

      if (!ingredient) {
        throw new ApiError(400, "Invalid ingredient");
      }

      try {
        convertQuantity(
          item.quantity,
          item.unit,
          ingredient.unit
        );
      } catch {
        throw new ApiError(
          400,
          "Incompatible ingredient unit"
        );
      }
    }

    const recipe = await prisma.recipe.create({
      data: {
        name: data.name,
        description: data.description,
        yield: data.yield,
        items: {
          create: data.items,
        },
      },
      include: {
        items: {
          include: {
            ingredient: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        success: true,
        data: recipe,
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof SyntaxError) {
      return handleApiError(
        new ApiError(400, "Invalid JSON")
      );
    }

    return handleApiError(error);
  }
}