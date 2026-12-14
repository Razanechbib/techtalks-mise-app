
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

type Context = {
  params: Promise<{ id: string }>;
};

// GET: Retrieve one purchase invoice with all details
export async function GET(
  _request: NextRequest,
  { params }: Context
) {
  try {
    const { id } = await params;

    if (!id || !id.trim()) {
      return NextResponse.json(
        { error: "Purchase ID is required." },
        { status: 400 }
      );
    }

    const purchase = await prisma.purchase.findUnique({
      where: { id },
      include: {
        supplier: {
          select: {
            id: true,
            name: true,
          },
        },
        items: {
          include: {
            ingredient: {
              select: {
                id: true,
                name: true,
                unit: true,
              },
            },
          },
          orderBy: {
            createdAt: "asc",
          },
        },
      },
    });

    if (!purchase) {
      return NextResponse.json(
        { error: "Purchase invoice not found." },
        { status: 404 }
      );
    }

    // Convert Decimal values into strings to preserve precision
    const result = {
      id: purchase.id,
      supplier: purchase.supplier,
      supplierId: purchase.supplierId,
      invoiceNumber: purchase.invoiceNumber,
      purchaseDate: purchase.purchaseDate.toISOString(),
      totalAmount: purchase.totalAmount.toString(),
      notes: purchase.notes,
      createdAt: purchase.createdAt.toISOString(),
      updatedAt: purchase.updatedAt.toISOString(),

      items: purchase.items.map((item) => ({
        id: item.id,
        ingredient: item.ingredient,
        ingredientId: item.ingredientId,
        quantity: item.quantity.toString(),
        unit: item.unit,
        unitPrice: item.unitPrice.toString(),
        totalPrice: item.totalPrice.toString(),
        createdAt: item.createdAt.toISOString(),
      })),
    };

    return NextResponse.json(result);

  } catch (error) {
    console.error("GET purchase details error:", error);

    return NextResponse.json(
      { error: "Failed to retrieve purchase invoice." },
      { status: 500 }
    );
  }
}
