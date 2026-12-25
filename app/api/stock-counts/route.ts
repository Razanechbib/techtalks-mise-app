import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

function parsePositiveNumber(value: unknown) {
  const num = typeof value === "string" ? Number(value) : value;
  if (typeof num !== "number" || !Number.isFinite(num) || num <= 0) return null;
  return num;
}

export async function GET(request: NextRequest) {
  try {
    const ingredientId = request.nextUrl.searchParams.get("ingredientId");

    const counts = await prisma.stockCount.findMany({
      where: ingredientId ? { ingredientId } : undefined,
      include: {
        ingredient: { select: { id: true, name: true, unit: true } },
      },
      orderBy: { countedAt: "desc" },
    });

    return NextResponse.json(counts);
  } catch {
    return NextResponse.json(
      { error: "Failed to load stock counts." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);

    const ingredientId =
      typeof body?.ingredientId === "string" ? body.ingredientId.trim() : "";
    const quantity = parsePositiveNumber(body?.quantity);
    const unit = typeof body?.unit === "string" ? body.unit.trim() : "";
    const countedBy =
      typeof body?.countedBy === "string" ? body.countedBy.trim() : null;
    const notes =
      typeof body?.notes === "string" ? body.notes.trim() : null;

    if (!ingredientId) {
      return NextResponse.json(
        { error: "Ingredient is required." },
        { status: 400 }
      );
    }

    if (quantity === null) {
      return NextResponse.json(
        { error: "Quantity must be a positive number." },
        { status: 400 }
      );
    }

    if (!unit) {
      return NextResponse.json({ error: "Unit is required." }, { status: 400 });
    }

    const ingredient = await prisma.ingredient.findUnique({
      where: { id: ingredientId },
    });
    if (!ingredient) {
      return NextResponse.json(
        { error: "Ingredient not found." },
        { status: 404 }
      );
    }

    const count = await prisma.stockCount.create({
      data: {
        ingredientId,
        quantity,
        unit,
        countedBy,
        notes,
      },
      include: {
        ingredient: { select: { id: true, name: true, unit: true } },
      },
    });

    return NextResponse.json(count, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to save stock count." },
      { status: 500 }
    );
  }
}
