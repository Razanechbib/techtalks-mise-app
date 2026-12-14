
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

// GET: Retrieve all suppliers
export async function GET() {
  try {
    const suppliers = await prisma.supplier.findMany({
      include: {
        _count: {
          select: { ingredients: true },
        },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json(suppliers);
  } catch (error) {
    console.error("GET suppliers error:", error);

    return NextResponse.json(
      { error: "Failed to retrieve suppliers." },
      { status: 500 }
    );
  }
}

// POST: Create a supplier
export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    if (
      typeof body !== "object" ||
      body === null ||
      !("name" in body) ||
      typeof body.name !== "string" ||
      !body.name.trim()
    ) {
      return NextResponse.json(
        { error: "Supplier name is required." },
        { status: 400 }
      );
    }

    const name = body.name.trim();

    const existing = await prisma.supplier.findFirst({
      where: { name: { equals: name, mode: "insensitive" } },
    });

    if (existing) {
      return NextResponse.json(
        { error: "This supplier already exists." },
        { status: 409 }
      );
    }

    const supplier = await prisma.supplier.create({
      data: { name },
    });

    return NextResponse.json(supplier, { status: 201 });
  } catch (error) {
    console.error("POST supplier error:", error);

    return NextResponse.json(
      { error: "Failed to create supplier." },
      { status: 500 }
    );
  }
}
