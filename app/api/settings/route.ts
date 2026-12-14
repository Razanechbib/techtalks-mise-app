import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

export async function GET() {
  try {
    const settings = await prisma.appSettings.upsert({
      where: { id: "default" },
      create: {
        id: "default",
        foodCostThreshold: 35,
      },
      update: {},
    });

    return NextResponse.json(settings);
  } catch (error) {
    console.error("Settings GET error:", error);
    return NextResponse.json(
      { error: "Failed to load settings" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const threshold = Number(body.foodCostThreshold);

    if (
      !Number.isFinite(threshold) ||
      threshold <= 0 ||
      threshold > 100
    ) {
      return NextResponse.json(
        { error: "Threshold must be between 0 and 100" },
        { status: 400 }
      );
    }

    const settings = await prisma.appSettings.upsert({
      where: { id: "default" },
      create: {
        id: "default",
        foodCostThreshold: threshold,
      },
      update: {
        foodCostThreshold: threshold,
      },
    });

    return NextResponse.json(settings);
  } catch (error) {
    console.error("Settings PUT error:", error);
    return NextResponse.json(
      { error: "Failed to update settings" },
      { status: 500 }
    );
  }
}