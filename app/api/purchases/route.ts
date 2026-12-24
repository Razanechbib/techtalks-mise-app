

import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { Prisma } from "@/app/generated/prisma/client";

// GET: Retrieve all purchases
export async function GET() {
  try {
    const purchases = await prisma.purchase.findMany({
      include: {
        supplier: true,
        items: {
          include: {
            ingredient: true,
          },
        },
      },
      orderBy: { purchaseDate: "desc" },
    });

    return NextResponse.json(purchases);
  } catch {
    return NextResponse.json(
      { error: "Failed to load purchases." },
      { status: 500 }
    );
  }
}

// POST: Create a purchase, save its items, and update supplier prices
export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);

    const supplierId =
      typeof body?.supplierId === "string" ? body.supplierId : "";

    const invoiceNumber =
      typeof body?.invoiceNumber === "string"
        ? body.invoiceNumber.trim() || null
        : null;

    const notes =
      typeof body?.notes === "string" ? body.notes.trim() || null : null;

    const purchaseDate = body?.purchaseDate
      ? new Date(body.purchaseDate)
      : new Date();

    const items = body?.items;

    if (!supplierId) {
      return NextResponse.json(
        { error: "Supplier is required." },
        { status: 400 }
      );
    }

    if (Number.isNaN(purchaseDate.getTime())) {
      return NextResponse.json(
        { error: "Invalid purchase date." },
        { status: 400 }
      );
    }

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "At least one purchase item is required." },
        { status: 400 }
      );
    }

    const validItems = items.map((item: any) => ({
      ingredientId: item?.ingredientId,
      quantity: Number(item?.quantity),
      unitPrice: Number(item?.unitPrice),
    }));

    for (const item of validItems) {
      if (
        typeof item.ingredientId !== "string" ||
        !item.ingredientId ||
        !Number.isFinite(item.quantity) ||
        item.quantity <= 0 ||
        !Number.isFinite(item.unitPrice) ||
        item.unitPrice < 0
      ) {
        return NextResponse.json(
          { error: "Invalid ingredient, quantity, or unit price." },
          { status: 400 }
        );
      }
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

    const ingredientIds = [
      ...new Set(validItems.map((item) => item.ingredientId)),
    ];

    const ingredients = await prisma.ingredient.findMany({
      where: { id: { in: ingredientIds } },
      select: {
        id: true,
        unit: true,
      },
    });

    if (ingredients.length !== ingredientIds.length) {
      return NextResponse.json(
        { error: "One or more ingredients were not found." },
        { status: 400 }
      );
    }

    const ingredientUnits = new Map(
      ingredients.map((ingredient) => [ingredient.id, ingredient.unit])
    );

    const totalAmount = validItems.reduce(
      (total, item) => total + item.quantity * item.unitPrice,
      0
    );

    // Save purchase and update supplier prices in one transaction
    const purchase = await prisma.$transaction(async (tx) => {
      const newPurchase = await tx.purchase.create({
        data: {
          supplierId,
          invoiceNumber,
          notes,
          purchaseDate,
          totalAmount: new Prisma.Decimal(totalAmount.toFixed(2)),
          items: {
            create: validItems.map((item) => {
              const lineTotal = item.quantity * item.unitPrice;

              return {
                ingredientId: item.ingredientId,
                quantity: new Prisma.Decimal(item.quantity),
                unitPrice: new Prisma.Decimal(item.unitPrice.toFixed(2)),
                lineTotal: new Prisma.Decimal(lineTotal.toFixed(2)),
              };
            }),
          },
        },
        include: {
          supplier: true,
          items: {
            include: { ingredient: true },
          },
        },
      });

      // Update or create each supplier-ingredient price
      for (const item of validItems) {
        const packUnit = ingredientUnits.get(item.ingredientId);

        if (!packUnit) {
          throw new Error("Ingredient unit not found.");
        }

        await tx.supplierIngredient.upsert({
          where: {
            ingredientId_supplierId: {
              ingredientId: item.ingredientId,
              supplierId,
            },
          },
          update: {
            purchasePrice: new Prisma.Decimal(item.unitPrice.toFixed(2)),
            packSize: new Prisma.Decimal("1"),
            packUnit,
          },
          create: {
            ingredientId: item.ingredientId,
            supplierId,
            purchasePrice: new Prisma.Decimal(item.unitPrice.toFixed(2)),
            packSize: new Prisma.Decimal("1"),
            packUnit,
          },
        });
      }

      return newPurchase;
    });

    return NextResponse.json(purchase, { status: 201 });
  } catch (error) {
    console.error("Purchase creation error:", error);

    return NextResponse.json(
      { error: "Failed to create purchase." },
      { status: 500 }
    );
  }
}
