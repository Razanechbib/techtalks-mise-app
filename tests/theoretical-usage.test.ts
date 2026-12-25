import { describe, it, expect } from "vitest";
import {
  calculateTheoreticalUsage,
  type SaleInput,
} from "../lib/theoretical-usage";

function createSale(
  soldQuantity = 20,
  recipeYield = 10,
  ingredientQuantity = 500,
  fromUnit = "g",
  toUnit = "g"
): SaleInput {
  return {
    quantity: soldQuantity,
    recipe: {
      yield: recipeYield,
      items: [
        {
          ingredientId: "flour-1",
          quantity: ingredientQuantity,
          unit: fromUnit,
          ingredient: {
            name: "Flour",
            unit: toUnit,
          },
        },
      ],
    },
  };
}

describe("Theoretical Usage", () => {
  it("calculates ingredient usage correctly", () => {
    const result = calculateTheoreticalUsage([
      createSale(),
    ]);

    expect(result[0].quantity).toBe(1000);
  });

  it("handles fractional recipe batches", () => {
    const result = calculateTheoreticalUsage([
      createSale(5, 10, 500),
    ]);

    expect(result[0].quantity).toBe(250);
  });

  it("converts kilograms to grams", () => {
    const result = calculateTheoreticalUsage([
      createSale(20, 10, 0.5, "kg", "g"),
    ]);

    expect(result[0].quantity).toBe(1000);
  });

  it("converts liters to milliliters", () => {
    const result = calculateTheoreticalUsage([
      createSale(20, 10, 0.5, "L", "ml"),
    ]);

    expect(result[0].quantity).toBe(1000);
  });

  it("aggregates usage across multiple recipes", () => {
    const result = calculateTheoreticalUsage([
      createSale(10, 10, 500),
      createSale(10, 10, 300),
    ]);

    expect(result).toHaveLength(1);
    expect(result[0].quantity).toBe(800);
  });

  it("returns empty results when no sales exist", () => {
    expect(calculateTheoreticalUsage([])).toEqual([]);
  });

  it("rejects zero sales quantity", () => {
    expect(() =>
      calculateTheoreticalUsage([createSale(0)])
    ).toThrow("Invalid sales quantity");
  });

  it("rejects negative sales quantity", () => {
    expect(() =>
      calculateTheoreticalUsage([createSale(-5)])
    ).toThrow("Invalid sales quantity");
  });

  it("rejects invalid recipe yield", () => {
    expect(() =>
      calculateTheoreticalUsage([createSale(20, 0)])
    ).toThrow("Invalid recipe yield");
  });

  it("rejects incompatible units", () => {
    expect(() =>
      calculateTheoreticalUsage([
        createSale(20, 10, 500, "g", "ml"),
      ])
    ).toThrow("Incompatible units");
  });
});