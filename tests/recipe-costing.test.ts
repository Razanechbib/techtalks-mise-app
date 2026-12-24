import { describe, expect, it } from "vitest";

import {
  convertQuantity,
  calculateIngredientCost,
  calculateRecipeCost,
  calculateCostPerPortion,
} from "../lib/recipe-costing";

describe("Unit conversion", () => {
  it("converts grams to kilograms", () => {
    expect(convertQuantity(500, "g", "kg")).toBe(0.5);
  });

  it("converts kilograms to grams", () => {
    expect(convertQuantity(2, "kg", "g")).toBe(2000);
  });

  it("converts milliliters to liters", () => {
    expect(convertQuantity(250, "ml", "l")).toBe(0.25);
  });

  it("converts liters to milliliters", () => {
    expect(convertQuantity(2, "l", "ml")).toBe(2000);
  });

  it("rejects incompatible units", () => {
    expect(() =>
      convertQuantity(500, "g", "ml")
    ).toThrow("Incompatible units");
  });

  it("rejects unknown units", () => {
    expect(() =>
      convertQuantity(5, "unknown", "g")
    ).toThrow();
  });

  it("rejects negative quantities", () => {
    expect(() =>
      convertQuantity(-5, "g", "kg")
    ).toThrow();
  });

  it("rejects zero quantities", () => {
    expect(() =>
      convertQuantity(0, "g", "kg")
    ).toThrow();
  });
});

describe("Ingredient costing", () => {
  it("calculates flour cost", () => {
    expect(
      calculateIngredientCost(500, "g", 2, 1, "kg")
    ).toBeCloseTo(1);
  });

  it("calculates sugar cost", () => {
    expect(
      calculateIngredientCost(200, "g", 1.5, 1, "kg")
    ).toBeCloseTo(0.3);
  });

  it("calculates milk cost", () => {
    expect(
      calculateIngredientCost(250, "ml", 2, 1, "l")
    ).toBeCloseTo(0.5);
  });

  it("handles different pack sizes", () => {
    expect(
      calculateIngredientCost(500, "g", 10, 5, "kg")
    ).toBeCloseTo(1);
  });

  it("rejects zero pack size", () => {
    expect(() =>
      calculateIngredientCost(500, "g", 2, 0, "kg")
    ).toThrow();
  });

  it("rejects negative purchase prices", () => {
    expect(() =>
      calculateIngredientCost(500, "g", -2, 1, "kg")
    ).toThrow();
  });
});

describe("Recipe costing", () => {
  it("calculates total recipe cost", () => {
    expect(
      calculateRecipeCost([1, 0.3, 0.5])
    ).toBeCloseTo(1.8);
  });

  it("rejects negative ingredient costs", () => {
    expect(() =>
      calculateRecipeCost([1, -2])
    ).toThrow();
  });

  it("calculates cost per portion", () => {
    expect(
      calculateCostPerPortion(1.8, 10)
    ).toBeCloseTo(0.18);
  });

  it("rejects zero portions", () => {
    expect(() =>
      calculateCostPerPortion(1.8, 0)
    ).toThrow();
  });

  it("rejects fractional portions", () => {
    expect(() =>
      calculateCostPerPortion(1.8, 2.5)
    ).toThrow();
  });

  it("rejects negative total cost", () => {
    expect(() =>
      calculateCostPerPortion(-1.8, 10)
    ).toThrow();
  });
});