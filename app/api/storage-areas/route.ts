import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const areas = await prisma.storageArea.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { ingredients: true } } },
    });
    return NextResponse.json(areas);
  } catch {
    return NextResponse.json(
      { error: "Failed to load storage areas." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => null);
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const description =
      typeof body?.description === "string" ? body.description.trim() : null;

    if (!name) {
      return NextResponse.json(
        { error: "Storage area name is required." },
        { status: 400 }
      );
    }

    const duplicate = await prisma.storageArea.findUnique({ where: { name } });
    if (duplicate) {
      return NextResponse.json(
        { error: "This storage area already exists." },
        { status: 409 }
      );
    }

    const area = await prisma.storageArea.create({
      data: { name, description },
    });

    return NextResponse.json(area, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create storage area." },
      { status: 500 }
    );
  }
}
