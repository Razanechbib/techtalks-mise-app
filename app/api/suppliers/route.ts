
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const suppliers = await prisma.supplier.findMany({
      where: {
        id: { not: "" },
        name: { not: "" },
      },
      orderBy: { name: "asc" },
    });

    return NextResponse.json(suppliers);
  } catch (error) {
    console.error("GET suppliers error:", error);

    return NextResponse.json(
      { error: "Failed to load suppliers." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = body.name?.trim();

    if (!name) {
      return NextResponse.json(
        { error: "Supplier name is required." },
        { status: 400 }
      );
    }

    const supplier = await prisma.supplier.create({
      data: {
        name,
      },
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
