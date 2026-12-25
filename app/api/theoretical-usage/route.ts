import { NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { ApiError, handleApiError } from "@/lib/api-error";
import { calculateTheoreticalUsage } from "@/lib/theoretical-usage";

export async function GET(request: Request) {
  try {
    const session = await auth();

    if (!session?.user) {
      throw new ApiError(401, "Unauthorized");
    }

    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date");

    if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new ApiError(400, "A valid date is required");
    }

    const saleDate = new Date(`${date}T00:00:00.000Z`);

    if (
      !Number.isFinite(saleDate.getTime()) ||
      saleDate.toISOString().slice(0, 10) !== date
    ) {
      throw new ApiError(400, "Invalid date");
    }

    const sales = await prisma.dailySale.findMany({
      where: {
        saleDate,
      },
      include: {
        recipe: {
          include: {
            items: {
              include: {
                ingredient: true,
              },
            },
          },
        },
      },
    });

    const usage = calculateTheoreticalUsage(
      sales.map((sale) => ({
        quantity: sale.quantity,
        recipe: {
          yield: sale.recipe.yield,
          items: sale.recipe.items.map((item) => ({
            ingredientId: item.ingredientId,
            quantity: Number(item.quantity),
            unit: item.unit,
            ingredient: {
              name: item.ingredient.name,
              unit: item.ingredient.unit,
            },
          })),
        },
      }))
    );

    return NextResponse.json({
      success: true,
      date,
      data: usage,
    });
  } catch (error) {
    return handleApiError(error);
  }
}