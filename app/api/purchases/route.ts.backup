
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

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
      orderBy: {
        purchaseDate: "desc",
      },
    });

    return NextResponse.json(purchases);
  } catch (error) {
    console.error("GET purchases error:", error);
    return NextResponse.json(
      { error: "Failed to fetch purchases" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      supplierId,
      invoiceNumber,
      purchaseDate,
      notes,
      items,
    } = body;

    if (!supplierId || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Supplier and at least one purchase item are required" },
        { status: 400 }
      );
    }

    const supplier = await prisma.supplier.findUnique({
      where: { id: supplierId },
    });

    if (!supplier) {
      return NextResponse.json(
        { error: "Supplier not found" },
        { status: 404 }
      );
    }

    const preparedItems = [];

    for (const item of items) {
      const quantity = Number(item.quantity);
      const unitPrice = Number(item.unitPrice);
      const unit = String(item.unit ?? "").trim();

      if (
        !item.ingredientId ||
        !unit ||
        !Number.isFinite(quantity) ||
        !Number.isFinite(unitPrice) ||
        quantity <= 0 ||
        unitPrice < 0
      ) {
        return NextResponse.json(
          { error: "Invalid purchase item data" },
          { status: 400 }
        );
      }

      const ingredient = await prisma.ingredient.findUnique({
        where: { id: item.ingredientId },
        select: { id: true },
      });

      if (!ingredient) {
        return NextResponse.json(
          { error: `Ingredient not found: ${item.ingredientId}` },
          { status: 404 }
        );
      }

      const totalPrice = quantity * unitPrice;

      preparedItems.push({
        ingredientId: item.ingredientId,
        quantity,
        unit,
        unitPrice,
        totalPrice: Number(totalPrice.toFixed(2)),
      });
    }

    const totalAmount = Number(
      preparedItems
        .reduce((sum, item) => sum + item.totalPrice, 0)
        .toFixed(2)
    );

    const purchase = await prisma.purchase.create({
      data: {
        supplierId,
        invoiceNumber: invoiceNumber?.trim() || null,
        purchaseDate: purchaseDate ? new Date(purchaseDate) : new Date(),
        notes: notes?.trim() || null,
        totalAmount,
        items: {
          create: preparedItems,
        },
      },
      include: {
        supplier: true,
        items: {
          include: {
            ingredient: true,
          },
        },
      },
    });

    return NextResponse.json(purchase, { status: 201 });
  } catch (error) {
    console.error("POST purchase error:", error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return NextResponse.json(
        { error: "This invoice number already exists for this supplier" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Failed to create purchase" },
      { status: 500 }
    );
  }
}
