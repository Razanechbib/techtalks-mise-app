import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

const allowedUnits = ["kg", "g", "L", "ml", "piece"];

const withSuppliers = {
  suppliers: { include: { supplier: true } },
};

export async function GET() {
  try {
    const ingredients = await prisma.ingredient.findMany({
      include: withSuppliers,
      orderBy: { name: "asc" },
    });

    return NextResponse.json(ingredients);
  } catch {
    return NextResponse.json(
      { error: "Failed to load ingredients." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const unit = body?.unit;

    if (!name) {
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

    const duplicate = await prisma.ingredient.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
    });

    if (duplicate) {
      return NextResponse.json(
        { error: "This ingredient already exists." },
        { status: 409 }
      );
    }

    const ingredient = await prisma.ingredient.create({
      data: { name, unit },
      include: withSuppliers,
    });

    return NextResponse.json(ingredient, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create ingredient." },
      { status: 500 }
    );
  }
}