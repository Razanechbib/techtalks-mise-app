import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const db = vi.hoisted(() => ({
  ingredient: { findUnique: vi.fn() },
  stockCount: { findMany: vi.fn(), create: vi.fn() },
  storageArea: { findMany: vi.fn(), findUnique: vi.fn(), create: vi.fn() },
}));

vi.mock("@/lib/prisma", () => ({ default: db }));

import { GET, POST } from "@/app/api/stock-counts/route";
import { GET as getAreas, POST as postArea } from "@/app/api/storage-areas/route";

function jsonRequest(method: string, body?: unknown) {
  return new NextRequest("http://localhost/api/stock-counts", {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("GET /api/stock-counts", () => {
  it("returns all counts", async () => {
    db.stockCount.findMany.mockResolvedValue([
      { id: "c1", quantity: "5", unit: "kg" },
    ]);
    const res = await GET(new NextRequest("http://localhost/api/stock-counts"));
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toHaveLength(1);
  });

  it("filters by ingredientId when provided", async () => {
    db.stockCount.findMany.mockResolvedValue([]);
    const res = await GET(
      new NextRequest("http://localhost/api/stock-counts?ingredientId=ing1")
    );
    expect(res.status).toBe(200);
    expect(db.stockCount.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { ingredientId: "ing1" } })
    );
  });
});

describe("POST /api/stock-counts", () => {
  it("rejects missing ingredientId", async () => {
    const res = await POST(jsonRequest("POST", { quantity: 5, unit: "kg" }));
    expect(res.status).toBe(400);
  });

  it("rejects invalid quantity (zero)", async () => {
    const res = await POST(
      jsonRequest("POST", { ingredientId: "i1", quantity: 0, unit: "kg" })
    );
    expect(res.status).toBe(400);
  });

  it("rejects negative quantity", async () => {
    const res = await POST(
      jsonRequest("POST", { ingredientId: "i1", quantity: -3, unit: "kg" })
    );
    expect(res.status).toBe(400);
  });

  it("rejects NaN quantity", async () => {
    const res = await POST(
      jsonRequest("POST", { ingredientId: "i1", quantity: "abc", unit: "kg" })
    );
    expect(res.status).toBe(400);
  });

  it("rejects missing unit", async () => {
    const res = await POST(
      jsonRequest("POST", { ingredientId: "i1", quantity: 5 })
    );
    expect(res.status).toBe(400);
  });

  it("returns 404 when ingredient does not exist", async () => {
    db.ingredient.findUnique.mockResolvedValue(null);
    const res = await POST(
      jsonRequest("POST", { ingredientId: "i1", quantity: 5, unit: "kg" })
    );
    expect(res.status).toBe(404);
  });

  it("creates a valid stock count", async () => {
    db.ingredient.findUnique.mockResolvedValue({ id: "i1", name: "cheese", unit: "kg" });
    db.stockCount.create.mockResolvedValue({
      id: "c1",
      ingredientId: "i1",
      quantity: "5",
      unit: "kg",
    });
    const res = await POST(
      jsonRequest("POST", { ingredientId: "i1", quantity: 5, unit: "kg", countedBy: "Sarah" })
    );
    expect(res.status).toBe(201);
    expect(db.stockCount.create).toHaveBeenCalledOnce();
  });
});

describe("GET /api/storage-areas", () => {
  it("returns areas", async () => {
    db.storageArea.findMany.mockResolvedValue([{ id: "a1", name: "Fridge" }]);
    const res = await getAreas();
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data).toHaveLength(1);
  });
});

describe("POST /api/storage-areas", () => {
  it("rejects empty name", async () => {
    const res = await postArea(jsonRequest("POST", { name: "  " }));
    expect(res.status).toBe(400);
  });

  it("rejects duplicate name", async () => {
    db.storageArea.findUnique.mockResolvedValue({ id: "a1", name: "Fridge" });
    const res = await postArea(jsonRequest("POST", { name: "Fridge" }));
    expect(res.status).toBe(409);
  });

  it("creates a valid area", async () => {
    db.storageArea.findUnique.mockResolvedValue(null);
    db.storageArea.create.mockResolvedValue({ id: "a1", name: "Fridge" });
    const res = await postArea(jsonRequest("POST", { name: "Fridge" }));
    expect(res.status).toBe(201);
    expect(db.storageArea.create).toHaveBeenCalledOnce();
  });
});
