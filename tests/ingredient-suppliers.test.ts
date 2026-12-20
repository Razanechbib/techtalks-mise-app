import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const db = vi.hoisted(() => ({
  ingredient: {
    findUnique: vi.fn(),
  },
  supplier: {
    findUnique: vi.fn(),
  },
  supplierIngredient: {
    findUnique: vi.fn(),
    upsert: vi.fn(),
    delete: vi.fn(),
  },
  supplierPriceHistory: {
    create: vi.fn(),
    findMany: vi.fn(),
  },
}));

vi.mock("@/lib/prisma", () => ({ default: db }));

import { POST, DELETE } from "@/app/api/ingredients/[id]/suppliers/route";

function postRequest(body: unknown) {
  return new NextRequest("http://localhost/api/ingredients/ing1/suppliers", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function deleteRequest(supplierId?: string) {
  const url = supplierId
    ? `http://localhost/api/ingredients/ing1/suppliers?supplierId=${supplierId}`
    : "http://localhost/api/ingredients/ing1/suppliers";
  return new NextRequest(url, { method: "DELETE" });
}

const ctx = { params: Promise.resolve({ id: "ing1" }) };

beforeEach(() => {
  vi.resetAllMocks();
});

describe("POST /api/ingredients/[id]/suppliers", () => {
  it("rejects missing supplierId", async () => {
    const res = await POST(
      postRequest({ purchasePrice: 10, packSize: 1, packUnit: "kg" }),
      ctx
    );
    expect(res.status).toBe(400);
  });

  it("rejects invalid purchase price", async () => {
    db.ingredient.findUnique.mockResolvedValue({ id: "ing1", unit: "kg" });
    const res = await POST(
      postRequest({ supplierId: "sup1", purchasePrice: -5, packSize: 1, packUnit: "kg" }),
      ctx
    );
    expect(res.status).toBe(400);
  });

  it("rejects invalid pack size", async () => {
    db.ingredient.findUnique.mockResolvedValue({ id: "ing1", unit: "kg" });
    const res = await POST(
      postRequest({ supplierId: "sup1", purchasePrice: 10, packSize: 0, packUnit: "kg" }),
      ctx
    );
    expect(res.status).toBe(400);
  });

  it("rejects incompatible pack unit", async () => {
    db.ingredient.findUnique.mockResolvedValue({ id: "ing1", unit: "kg" });
    const res = await POST(
      postRequest({ supplierId: "sup1", purchasePrice: 10, packSize: 1, packUnit: "L" }),
      ctx
    );
    expect(res.status).toBe(400);
  });

  it("returns 404 when ingredient does not exist", async () => {
    db.ingredient.findUnique.mockResolvedValue(null);
    const res = await POST(
      postRequest({ supplierId: "sup1", purchasePrice: 10, packSize: 1, packUnit: "kg" }),
      ctx
    );
    expect(res.status).toBe(404);
  });

  it("returns 404 when supplier does not exist", async () => {
    db.ingredient.findUnique.mockResolvedValue({ id: "ing1", unit: "kg" });
    db.supplier.findUnique.mockResolvedValue(null);
    const res = await POST(
      postRequest({ supplierId: "sup1", purchasePrice: 10, packSize: 1, packUnit: "kg" }),
      ctx
    );
    expect(res.status).toBe(404);
  });

  it("creates a new supplier relationship (upsert create)", async () => {
    db.ingredient.findUnique.mockResolvedValue({ id: "ing1", unit: "kg" });
    db.supplier.findUnique.mockResolvedValue({ id: "sup1", name: "Test Supplier" });
    db.supplierIngredient.upsert.mockResolvedValue({ id: "link1" });
    db.supplierPriceHistory.create.mockResolvedValue({ id: "history1" });
    db.ingredient.findUnique
      .mockResolvedValueOnce({ id: "ing1", unit: "kg" })
      .mockResolvedValueOnce({
        id: "ing1",
        unit: "kg",
        suppliers: [{ id: "link1", supplier: { id: "sup1", name: "Test Supplier" } }],
      });

    const res = await POST(
      postRequest({ supplierId: "sup1", purchasePrice: 10, packSize: 1, packUnit: "kg" }),
      ctx
    );
    expect(res.status).toBe(200);
    expect(db.supplierIngredient.upsert).toHaveBeenCalledOnce();
    expect(db.supplierPriceHistory.create).toHaveBeenCalledOnce();
  });

  it("updates existing supplier relationship (upsert update)", async () => {
    db.ingredient.findUnique.mockResolvedValue({ id: "ing1", unit: "kg" });
    db.supplier.findUnique.mockResolvedValue({ id: "sup1", name: "Test Supplier" });
    db.supplierIngredient.upsert.mockResolvedValue({ id: "link1" });
    db.supplierPriceHistory.create.mockResolvedValue({ id: "history2" });
    db.ingredient.findUnique
      .mockResolvedValueOnce({ id: "ing1", unit: "kg" })
      .mockResolvedValueOnce({
        id: "ing1",
        unit: "kg",
        suppliers: [{ id: "link1", supplier: { id: "sup1", name: "Test Supplier" } }],
      });

    const res = await POST(
      postRequest({ supplierId: "sup1", purchasePrice: 20, packSize: 2, packUnit: "kg" }),
      ctx
    );
    expect(res.status).toBe(200);
    expect(db.supplierPriceHistory.create).toHaveBeenCalledOnce();
  });
});

describe("DELETE /api/ingredients/[id]/suppliers", () => {
  it("rejects missing supplierId query param", async () => {
    const res = await DELETE(deleteRequest(), ctx);
    expect(res.status).toBe(400);
  });

  it("returns 404 when supplier relationship does not exist", async () => {
    db.supplierIngredient.findUnique.mockResolvedValue(null);
    const res = await DELETE(deleteRequest("sup1"), ctx);
    expect(res.status).toBe(404);
  });

  it("removes existing supplier relationship", async () => {
    db.supplierIngredient.findUnique.mockResolvedValue({ id: "link1" });
    db.supplierIngredient.delete.mockResolvedValue({});
    db.ingredient.findUnique.mockResolvedValue({
      id: "ing1",
      unit: "kg",
      suppliers: [],
    });

    const res = await DELETE(deleteRequest("sup1"), ctx);
    expect(res.status).toBe(200);
    expect(db.supplierIngredient.delete).toHaveBeenCalledOnce();
  });
});
