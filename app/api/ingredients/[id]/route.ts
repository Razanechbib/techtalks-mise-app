import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

const allowedUnits = ["kg", "g", "L", "ml", "piece"];

// Units in the same group can be converted into each other
const unitGroups: Record<string, string> = {
  kg: "weight",
  g: "weight",
  L: "volume",
  ml: "volume",
  piece: "count",
};

type Context = {
  params: Promise<{ id: string }>;
};

export async function PUT(request: NextRequest, context: Context) {
  try {
    const { id } = await context.params;
    const body: unknown = await request.json();

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Invalid request body." },
        { status: 400 }
      );
    }

    const { name, unit } = body as {
      name?: unknown;
      unit?: unknown;
    };

    if (typeof name !== "string" || !name.trim()) {
      return NextResponse.json(
        { error: "Ingredient name is required." },
        { status: 400 }
      );
    }

    if (typeof unit !== "string" || !allowedUnits.includes(unit)) {
      return NextResponse.json(
        { error: "Invalid measurement unit." },
        { status: 400 }
      );
    }

    const existing = await prisma.ingredient.findUnique({
      where: { id },
      include: { suppliers: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Ingredient not found." },
        { status: 404 }
      );
    }

    const incompatible = existing.suppliers.some(
      (link) => unitGroups[link.packUnit] !== unitGroups[unit]
    );

    if (incompatible) {
      return NextResponse.json(
        { error: "Remove the supplier prices before changing the unit type." },
        { status: 409 }
      );
    }

    const duplicate = await prisma.ingredient.findFirst({
      where: {
        name: { equals: name.trim(), mode: "insensitive" },
        NOT: { id },
      },
    });

    if (duplicate) {
      return NextResponse.json(
        { error: "This ingredient already exists." },
        { status: 409 }
      );
    }

    const ingredient = await prisma.ingredient.update({
      where: { id },
      data: {
        name: name.trim(),
        unit,
      },
      include: { suppliers: { include: { supplier: true } } },
    });

    return NextResponse.json(ingredient);
  } catch {
    return NextResponse.json(
      { error: "Failed to update ingredient." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest, context: Context) {
  try {
    const { id } = await context.params;

    const existing = await prisma.ingredient.findUnique({
      where: { id },
      include: { suppliers: true },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Ingredient not found." },
        { status: 404 }
      );
    }

    const [purchases, recipes] = await Promise.all([
      prisma.purchaseItem.count({ where: { ingredientId: id } }),
      prisma.recipeItem.count({ where: { ingredientId: id } }),
    ]);

    if (purchases > 0 || recipes > 0) {
      return NextResponse.json(
        { error: "Ingredient is used in purchases or recipes and cannot be deleted." },
        { status: 409 }
      );
    }

    if (existing.suppliers.length > 0) {
      return NextResponse.json(
        { error: "Cannot delete an ingredient linked to suppliers." },
        { status: 409 }
      );
    }

    await prisma.ingredient.delete({ where: { id } });

    return NextResponse.json({ message: "Ingredient deleted successfully." });
  } catch {
    return NextResponse.json(
      { error: "Failed to delete ingredient." },
      { status: 500 }
    );
  }
}