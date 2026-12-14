import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

type Context = {
  params: Promise<{ id: string }>;
};

// Units in the same group can be converted into each other
const unitGroups: Record<string, string> = {
  kg: "weight",
  g: "weight",
  L: "volume",
  ml: "volume",
  piece: "count",
};

const withSuppliers = {
  suppliers: { include: { supplier: true } },
};

function fail(error: string, status: number) {
  return NextResponse.json({ error }, { status });
}

// Creates a supplier link, or updates it if it already exists
export async function POST(request: NextRequest, context: Context) {
  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return fail("Invalid request body.", 400);
    }

    const { supplierId, packUnit } = body;
    const price = Number(body.purchasePrice);
    const size = Number(body.packSize);

    if (typeof supplierId !== "string" || !supplierId) {
      return fail("Supplier is required.", 400);
    }

    if (!Number.isFinite(price) || price < 0.01 || price >= 100000000) {
      return fail("Purchase price must be a positive number.", 400);
    }

    if (!Number.isFinite(size) || size < 0.001 || size >= 10000000) {
      return fail("Pack size must be a positive number.", 400);
    }

    const ingredient = await prisma.ingredient.findUnique({ where: { id } });
    if (!ingredient) return fail("Ingredient not found.", 404);

    const supplier = await prisma.supplier.findUnique({
      where: { id: supplierId },
    });
    if (!supplier) return fail("Supplier not found.", 404);

    if (
      typeof packUnit !== "string" ||
      !unitGroups[packUnit] ||
      unitGroups[packUnit] !== unitGroups[ingredient.unit]
    ) {
      return fail(
        `Pack unit is not compatible with the ingredient unit (${ingredient.unit}).`,
        400
      );
    }

    const data = { purchasePrice: price, packSize: size, packUnit };

    await prisma.supplierIngredient.upsert({
      where: { ingredientId_supplierId: { ingredientId: id, supplierId } },
      create: { ingredientId: id, supplierId, ...data },
      update: data,
    });

    const updated = await prisma.ingredient.findUnique({
      where: { id },
      include: withSuppliers,
    });

    return NextResponse.json(updated);
  } catch {
    return fail("Failed to save supplier link.", 500);
  }
}

export async function DELETE(request: NextRequest, context: Context) {
  try {
    const { id } = await context.params;
    const supplierId = request.nextUrl.searchParams.get("supplierId");

    if (!supplierId) return fail("Supplier is required.", 400);

    await prisma.supplierIngredient.deleteMany({
      where: { ingredientId: id, supplierId },
    });

    const updated = await prisma.ingredient.findUnique({
      where: { id },
      include: withSuppliers,
    });

    if (!updated) return fail("Ingredient not found.", 404);

    return NextResponse.json(updated);
  } catch {
    return fail("Failed to remove supplier link.", 500);
  }
}