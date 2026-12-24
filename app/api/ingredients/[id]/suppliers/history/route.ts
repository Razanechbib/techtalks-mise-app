import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: ingredientId } = await context.params;

    const history = await prisma.supplierPriceHistory.findMany({
      where: {
        supplierIngredient: { ingredientId },
      },
      include: {
        supplierIngredient: {
          include: { supplier: true },
        },
      },
      orderBy: { effectiveDate: "desc" },
    });

    return NextResponse.json(history);
  } catch {
    return NextResponse.json(
      { error: "Failed to load price history." },
      { status: 500 }
    );
  }
}
