
import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

type Context = {
  params: Promise<{ id: string }>;
};

// GET: Retrieve one supplier
export async function GET(
  _request: NextRequest,
  { params }: Context
) {
  try {
    const { id } = await params;

    const supplier = await prisma.supplier.findUnique({
      where: { id },
      include: {
        ingredients: {
          include: {
            ingredient: true,
          },
        },
      },
    });

    if (!supplier) {
      return NextResponse.json(
        { error: "Supplier not found." },
        { status: 404 }
      );
    }

    return NextResponse.json(supplier);
  } catch (error) {
    console.error("GET supplier error:", error);

    return NextResponse.json(
      { error: "Failed to retrieve supplier." },
      { status: 500 }
    );
  }
}

// PUT: Update supplier
export async function PUT(
  request: NextRequest,
  { params }: Context
) {
  try {
    const { id } = await params;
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

    const existing = await prisma.supplier.findUnique({
      where: { id },
    });

    if (!existing) {
      return NextResponse.json(
        { error: "Supplier not found." },
        { status: 404 }
      );
    }

    const duplicate = await prisma.supplier.findFirst({
      where: {
        name: { equals: name, mode: "insensitive" },
        NOT: { id },
      },
    });

    if (duplicate) {
      return NextResponse.json(
        { error: "Another supplier already uses this name." },
        { status: 409 }
      );
    }

    const supplier = await prisma.supplier.update({
      where: { id },
      data: { name },
    });

    return NextResponse.json(supplier);
  } catch (error) {
    console.error("PUT supplier error:", error);

    return NextResponse.json(
      { error: "Failed to update supplier." },
      { status: 500 }
    );
  }
}

// DELETE: Delete supplier if it has no linked ingredients
export async function DELETE(
  _request: NextRequest,
  { params }: Context
) {
  try {
    const { id } = await params;

    const supplier = await prisma.supplier.findUnique({
      where: { id },
      include: {
        _count: {
          select: { ingredients: true },
        },
      },
    });

    if (!supplier) {
      return NextResponse.json(
        { error: "Supplier not found." },
        { status: 404 }
      );
    }

    if (supplier._count.ingredients > 0) {
      return NextResponse.json(
        {
          error: "Cannot delete this supplier because it is linked to ingredients.",
        },
        { status: 409 }
      );
    }

    await prisma.supplier.delete({
      where: { id },
    });

    return NextResponse.json({
      message: "Supplier deleted successfully.",
    });
  } catch (error) {
    console.error("DELETE supplier error:", error);

    return NextResponse.json(
      { error: "Failed to delete supplier." },
      { status: 500 }
    );
  }
}
