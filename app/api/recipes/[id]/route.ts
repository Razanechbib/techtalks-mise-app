import { NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { updateRecipeSchema } from "@/lib/validation";
import { ApiError, handleApiError } from "@/lib/api-error";
import { Prisma } from "@/app/generated/prisma/client";
import { convertQuantity } from "@/lib/recipe-costing";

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
            ingredient: true,
          },
        },
      },
    });

    if (!recipe) {
      throw new ApiError(404, "Recipe not found");
    }

    return NextResponse.json({
      success: true,
      data: recipe,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  { params }: Context
) {
  try {
    const session = await auth();

    if (!session?.user) {
      throw new ApiError(401, "Unauthorized");
    }

    const { id } = await params;
    const body = await request.json();
    const data = updateRecipeSchema.parse(body);

    const { items, ...recipeData } = data;

    if (Object.keys(data).length === 0) {
      throw new ApiError(400, "No changes provided");
    }

    if (items) {
      const ingredients = await prisma.ingredient.findMany({
        where: {
          id: {
            in: items.map((item) => item.ingredientId),
          },
        },
        select: {
          id: true,
          unit: true,
        },
      });

      if (ingredients.length !== items.length) {
        throw new ApiError(400, "Invalid ingredient");
      }

      for (const item of items) {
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
    }

    const recipe = await prisma.recipe.update({
      where: { id },
      data: {
        ...recipeData,
        ...(items
          ? {
              items: {
                deleteMany: {},
                create: items,
              },
            }
          : {}),
      },
      include: {
        items: {
          include: {
            ingredient: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: recipe,
    });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return handleApiError(
        new ApiError(400, "Invalid JSON")
      );
    }

    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return handleApiError(
        new ApiError(404, "Recipe not found")
      );
    }

    return handleApiError(error);
  }
}

export async function DELETE(
  request: Request,
  { params }: Context
) {
  try {
    const session = await auth();

    if (!session?.user) {
      throw new ApiError(401, "Unauthorized");
    }

    const { id } = await params;

    await prisma.recipe.delete({
      where: { id },
    });

    return NextResponse.json({
      success: true,
      message: "Recipe deleted successfully",
    });
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return handleApiError(
        new ApiError(404, "Recipe not found")
      );
    }

    return handleApiError(error);
  }
}