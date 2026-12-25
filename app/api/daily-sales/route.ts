import { NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { ApiError, handleApiError } from "@/lib/api-error";
import { z } from "zod";

const dailySaleSchema = z.object({
  recipeId: z.string().trim().min(1),
  quantity: z.number().int().min(1).max(2147483647),
  saleDate: z.string(),
});

function parseSaleDate(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new ApiError(400, "Invalid sale date");
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  if (
    !Number.isFinite(date.getTime()) ||
    date.toISOString().slice(0, 10) !== value
  ) {
    throw new ApiError(400, "Invalid sale date");
  }

  return date;
}

export async function GET(request: Request) {
  try {
    const session = await auth();

    if (!session?.user) {
      throw new ApiError(401, "Unauthorized");
    }

    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date");

    const sales = await prisma.dailySale.findMany({
      where: date !== null
        ? { saleDate: parseSaleDate(date) }
        : {},
      include: {
        recipe: {
          select: {
            id: true,
            name: true,
            yield: true,
          },
        },
      },
      orderBy: {
        saleDate: "desc",
      },
    });

    return NextResponse.json({
      success: true,
      data: sales,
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
    const result = dailySaleSchema.safeParse(body);

    if (!result.success) {
      throw new ApiError(400, "Invalid sales data");
    }

    const data = result.data;
    const saleDate = parseSaleDate(data.saleDate);

    const recipe = await prisma.recipe.findUnique({
      where: {
        id: data.recipeId,
      },
    });

    if (!recipe) {
      throw new ApiError(404, "Recipe not found");
    }

    const sale = await prisma.dailySale.upsert({
      where: {
        recipeId_saleDate: {
          recipeId: data.recipeId,
          saleDate,
        },
      },
      update: {
        quantity: data.quantity,
      },
      create: {
        recipeId: data.recipeId,
        quantity: data.quantity,
        saleDate,
      },
      include: {
        recipe: {
          select: {
            id: true,
            name: true,
            yield: true,
          },
        },
      },
    });

    return NextResponse.json({
      success: true,
      data: sale,
    });
  } catch (error) {
    if (error instanceof SyntaxError) {
      return handleApiError(
        new ApiError(400, "Invalid JSON")
      );
    }

    return handleApiError(error);
  }
}