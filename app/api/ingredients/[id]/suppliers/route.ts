import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

const compatibleUnits: Record<string, string[]> = {
  kg: ["kg", "g"],
  g: ["kg", "g"],
  L: ["L", "ml"],
  ml: ["L", "ml"],
  piece: ["piece"],
};

function parsePositiveNumber(value: unknown) {
  const num = typeof value === "string" ? Number(value) : value;
  if (typeof num !== "number" || !Number.isFinite(num) || num <= 0) {
    return null;
  }
  return num;
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: ingredientId } = await context.params;
    const body = await request.json().catch(() => null);

    const supplierId =
      typeof body?.supplierId === "string" ? body.supplierId.trim() : "";
    const purchasePrice = parsePositiveNumber(body?.purchasePrice);
    const packSize = parsePositiveNumber(body?.packSize);
    const packUnit =
      typeof body?.packUnit === "string" ? body.packUnit.trim() : "";

    if (!supplierId) {
      return NextResponse.json(
        { error: "Supplier is required." },
        { status: 400 }
      );
    }

    if (purchasePrice === null) {
      return NextResponse.json(
        { error: "Price must be a positive number." },
        { status: 400 }
      );
    }

    if (packSize === null) {
      return NextResponse.json(
        { error: "Pack size must be a positive number." },
        { status: 400 }
      );
    }

    let effectiveDate = new Date();
    if (body?.effectiveDate !== undefined) {
      const parsed = new Date(body.effectiveDate);
      if (isNaN(parsed.getTime())) {
        return NextResponse.json(
          { error: "Invalid effective date." },
          { status: 400 }
        );
      }
      effectiveDate = parsed;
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

    const allowed = compatibleUnits[ingredient.unit] ?? [];
    if (!packUnit || !allowed.includes(packUnit)) {
      return NextResponse.json(
        { error: "Invalid pack unit for this ingredient." },
        { status: 400 }
      );
    }

    const supplier = await prisma.supplier.findUnique({
      where: { id: supplierId },
    });

    if (!supplier) {
      return NextResponse.json(
        { error: "Supplier not found." },
        { status: 404 }
      );
    }

    const link = await prisma.$transaction(async (tx) => {
      const upserted = await tx.supplierIngredient.upsert({
        where: {
          ingredientId_supplierId: { ingredientId, supplierId },
        },
        update: { purchasePrice, packSize, packUnit },
        create: { ingredientId, supplierId, purchasePrice, packSize, packUnit },
        include: { supplier: true },
      });

      await tx.supplierPriceHistory.create({
        data: {
          supplierIngredientId: upserted.id,
          purchasePrice,
          packSize,
          packUnit,
          effectiveDate,
        },
      });

      return upserted;
    });

    const updated = await prisma.ingredient.findUnique({
      where: { id: ingredientId },
      include: { suppliers: { include: { supplier: true } } },
    });

    return NextResponse.json(updated ?? link, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Failed to save supplier price." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: ingredientId } = await context.params;
    const supplierId = request.nextUrl.searchParams.get("supplierId")?.trim();

    if (!supplierId) {
      return NextResponse.json(
        { error: "Supplier is required." },
        { status: 400 }
      );
    }

    const existing = await prisma.supplierIngredient.findUnique({
      where: {
        ingredientId_supplierId: { ingredientId, supplierId },
      },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Supplier link not found." },
        { status: 404 }
      );
    }

    await prisma.supplierIngredient.delete({
      where: {
        ingredientId_supplierId: { ingredientId, supplierId },
      },
    });

    const updated = await prisma.ingredient.findUnique({
      where: { id: ingredientId },
      include: { suppliers: { include: { supplier: true } } },
    });

    return NextResponse.json(updated ?? { ok: true }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Failed to remove supplier price." },
      { status: 500 }
    );
  }
}
