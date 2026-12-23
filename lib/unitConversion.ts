export const unitGroups: Record<string, string> = {
  kg: "weight",
  g: "weight",
  mg: "weight",
  L: "volume",
  ml: "volume",
  piece: "count",
  pcs: "count",
};

const conversionFactors: Record<string, Record<string, number>> = {
  kg: { kg: 1, g: 1000, mg: 1_000_000 },
  g: { kg: 0.001, g: 1, mg: 1000 },
  mg: { kg: 0.000001, g: 0.001, mg: 1 },
  L: { L: 1, ml: 1000 },
  ml: { L: 0.001, ml: 1 },
  piece: { piece: 1, pcs: 1 },
  pcs: { piece: 1, pcs: 1 },
};

export function areUnitsCompatible(from: string, to: string): boolean {
  return unitGroups[from] !== undefined && unitGroups[from] === unitGroups[to];
}

export function convertUnit(value: number, from: string, to: string): number {
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error("Quantity must be a positive finite number.");
  }
  if (!areUnitsCompatible(from, to)) {
    throw new Error(`Incompatible units: ${from} -> ${to}`);
  }
  const factor = conversionFactors[from]?.[to];
  if (factor === undefined) {
    throw new Error(`No conversion factor for ${from} -> ${to}`);
  }
  return value * factor;
}
