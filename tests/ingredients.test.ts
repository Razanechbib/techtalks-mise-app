import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const db = vi.hoisted(() => ({
  ingredient: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  purchaseItem: { count: vi.fn() },
  recipeItem: { count: vi.fn() },
}));

vi.mock("@/lib/prisma", () => ({ default: db }));

import { POST } from "@/app/api/ingredients/route";
import { PUT, DELETE } from "@/app/api/ingredients/[id]/route";

function jsonRequest(method: string, body?: unknown) {
  return new NextRequest("http://localhost/api/ingredients", {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

const ctx = { params: Promise.resolve({ id: "ing1" }) };

beforeEach(() => {
  vi.resetAllMocks();
});

describe("POST /api/ingredients", () => {
  it("rejects an empty name", async () => {
    const res = await POST(jsonRequest("POST", { name: "  ", unit: "kg" }));
    expect(res.status).toBe(400);
  });

  it("rejects an invalid unit", async () => {
    const res = await POST(jsonRequest("POST", { name: "Salt", unit: "box" }));
    expect(res.status).toBe(400);
  });

  it("rejects a duplicate name", async () => {
    db.ingredient.findFirst.mockResolvedValue({ id: "other" });
    const res = await POST(jsonRequest("POST", { name: "salt", unit: "kg" }));
    expect(res.status).toBe(409);
    expect(db.ingredient.create).not.toHaveBeenCalled();
  });

  it("creates a valid ingredient", async () => {
    db.ingredient.findFirst.mockResolvedValue(null);
    db.ingredient.create.mockResolvedValue({
      id: "ing1",
      name: "Salt",
      unit: "kg",
      suppliers: [],
    });
    const res = await POST(jsonRequest("POST", { name: " Salt ", unit: "kg" }));
    expect(res.status).toBe(201);
    expect(db.ingredient.create.mock.calls[0][0].data).toEqual({
      name: "Salt",
      unit: "kg",
    });
  });
});

describe("PUT /api/ingredients/[id]", () => {
  it("rejects an invalid unit", async () => {
    const res = await PUT(jsonRequest("PUT", { name: "Salt", unit: "box" }), ctx);
    expect(res.status).toBe(400);
  });

  it("returns 404 when the ingredient does not exist", async () => {
    db.ingredient.findUnique.mockResolvedValue(null);
    const res = await PUT(jsonRequest("PUT", { name: "Salt", unit: "kg" }), ctx);
    expect(res.status).toBe(404);
  });

  it("blocks changing the unit type when supplier prices exist", async () => {
    db.ingredient.findUnique.mockResolvedValue({
      id: "ing1",
      suppliers: [{ packUnit: "kg" }],
    });
    const res = await PUT(jsonRequest("PUT", { name: "Salt", unit: "L" }), ctx);
    expect(res.status).toBe(409);
    expect(db.ingredient.update).not.toHaveBeenCalled();
  });

  it("rejects a name used by another ingredient", async () => {
    db.ingredient.findUnique.mockResolvedValue({ id: "ing1", suppliers: [] });
    db.ingredient.findFirst.mockResolvedValue({ id: "other" });
    const res = await PUT(jsonRequest("PUT", { name: "Sugar", unit: "kg" }), ctx);
    expect(res.status).toBe(409);
  });

  it("updates a valid ingredient", async () => {
    db.ingredient.findUnique.mockResolvedValue({ id: "ing1", suppliers: [] });
    db.ingredient.findFirst.mockResolvedValue(null);
    db.ingredient.update.mockResolvedValue({
      id: "ing1",
      name: "Sea Salt",
      unit: "g",
      suppliers: [],
    });
    const res = await PUT(jsonRequest("PUT", { name: "Sea Salt", unit: "g" }), ctx);
    expect(res.status).toBe(200);
  });
});

describe("DELETE /api/ingredients/[id]", () => {
  it("returns 404 when the ingredient does not exist", async () => {
    db.ingredient.findUnique.mockResolvedValue(null);
    const res = await DELETE(jsonRequest("DELETE"), ctx);
    expect(res.status).toBe(404);
  });

  it("blocks deleting an ingredient used in recipes", async () => {
    db.ingredient.findUnique.mockResolvedValue({ id: "ing1", suppliers: [] });
    db.purchaseItem.count.mockResolvedValue(0);
    db.recipeItem.count.mockResolvedValue(2);
    const res = await DELETE(jsonRequest("DELETE"), ctx);
    expect(res.status).toBe(409);
    expect(db.ingredient.delete).not.toHaveBeenCalled();
  });

  it("blocks deleting an ingredient linked to a supplier", async () => {
    db.ingredient.findUnique.mockResolvedValue({
      id: "ing1",
      suppliers: [{ id: "link1" }],
    });
    db.purchaseItem.count.mockResolvedValue(0);
    db.recipeItem.count.mockResolvedValue(0);
    const res = await DELETE(jsonRequest("DELETE"), ctx);
    expect(res.status).toBe(409);
  });

  it("deletes an unused ingredient", async () => {
    db.ingredient.findUnique.mockResolvedValue({ id: "ing1", suppliers: [] });
    db.purchaseItem.count.mockResolvedValue(0);
    db.recipeItem.count.mockResolvedValue(0);
    db.ingredient.delete.mockResolvedValue({});
    const res = await DELETE(jsonRequest("DELETE"), ctx);
    expect(res.status).toBe(200);
    expect(db.ingredient.delete).toHaveBeenCalledOnce();
  });
});