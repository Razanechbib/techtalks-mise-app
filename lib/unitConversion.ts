export const unitGroups: Record<string, string> = {
  kg: "weight",
  g: "weight",
  L: "volume",
  ml: "volume",
  piece: "count",
};

const conversionFactors: Record<string, Record<string, number>> = {
  kg: { kg: 1, g: 1000 },
  g: { kg: 0.001, g: 1 },
  L: { L: 1, ml: 1000 },
  ml: { L: 0.001, ml: 1 },
  piece: { piece: 1 },
};

export function areUnitsCompatible(from: string, to: string): boolean {
  return unitGroups[from] !== undefined && unitGroups[from] === unitGroups[to];
}

export function convertUnit(value: number, from: string, to: string): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error("Conversion value must be a finite number.");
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
