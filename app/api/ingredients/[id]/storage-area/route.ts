import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function PUT(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const storageAreaId =
      typeof body?.storageAreaId === "string" && body.storageAreaId.trim()
        ? body.storageAreaId.trim()
        : null;

    const ingredient = await prisma.ingredient.findUnique({ where: { id } });
    if (!ingredient) {
      return NextResponse.json(
        { error: "Ingredient not found." },
        { status: 404 }
      );
    }

    if (storageAreaId) {
      const area = await prisma.storageArea.findUnique({
        where: { id: storageAreaId },
      });
      if (!area) {
        return NextResponse.json(
          { error: "Storage area not found." },
          { status: 404 }
        );
      }
    }

    const updated = await prisma.ingredient.update({
      where: { id },
      data: { storageAreaId },
      include: { storageArea: true },
    });

    return NextResponse.json(updated);
  } catch {
    return NextResponse.json(
      { error: "Failed to update storage area." },
      { status: 500 }
    );
  }
}
