import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const suppliers = await prisma.supplier.findMany({
      orderBy: { name: "asc" },
    });

    return NextResponse.json(suppliers);
  } catch {
    return NextResponse.json(
      { error: "Failed to load suppliers." },
      { status: 500 }
    );
  }
}
