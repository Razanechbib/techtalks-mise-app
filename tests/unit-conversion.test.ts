import { describe, expect, it } from "vitest";
import { areUnitsCompatible, convertUnit } from "@/lib/unitConversion";

describe("unit conversion", () => {
  it("converts 1 kg to 1000 g", () => {
    expect(convertUnit(1, "kg", "g")).toBe(1000);
  });

  it("converts 1000 g to 1 kg", () => {
    expect(convertUnit(1000, "g", "kg")).toBe(1);
  });

  it("converts 1 L to 1000 ml", () => {
    expect(convertUnit(1, "L", "ml")).toBe(1000);
  });

  it("converts 500 ml to 0.5 L", () => {
    expect(convertUnit(500, "ml", "L")).toBe(0.5);
  });

  it("keeps piece unchanged", () => {
    expect(convertUnit(5, "piece", "piece")).toBe(5);
  });

  it("rejects kg to L (incompatible)", () => {
    expect(() => convertUnit(1, "kg", "L")).toThrow();
  });

  it("rejects piece to kg (incompatible)", () => {
    expect(() => convertUnit(1, "piece", "kg")).toThrow();
  });

  it("returns false for areUnitsCompatible on incompatible units", () => {
    expect(areUnitsCompatible("kg", "L")).toBe(false);
  });

  it("returns true for areUnitsCompatible on kg/g", () => {
    expect(areUnitsCompatible("kg", "g")).toBe(true);
  });

  it("returns false for unknown units", () => {
    expect(areUnitsCompatible("kg", "box")).toBe(false);
  });
});

describe("unit conversion edge cases", () => {
  it("handles zero", () => {
    expect(convertUnit(0, "kg", "g")).toBe(0);
  });

  it("handles negative values", () => {
    expect(convertUnit(-1, "kg", "g")).toBe(-1000);
  });

  it("rejects NaN", () => {
    expect(() => convertUnit(NaN, "kg", "g")).toThrow();
  });

  it("rejects Infinity", () => {
    expect(() => convertUnit(Infinity, "kg", "g")).toThrow();
  });

  it("rejects -Infinity", () => {
    expect(() => convertUnit(-Infinity, "kg", "g")).toThrow();
  });

  it("rejects non-number input", () => {
    // @ts-expect-error - testing runtime safety
    expect(() => convertUnit("5", "kg", "g")).toThrow();
  });
});
