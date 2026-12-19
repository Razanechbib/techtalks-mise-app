"use client";

import { useEffect, useState } from "react";

type Link = {
  id: string;
  supplierId: string;
  purchasePrice: string | number;
  packSize: string | number;
  packUnit: string;
  supplier: { id: string; name: string };
};

type Ingredient = {
  id: string;
  name: string;
  unit: string;
  suppliers?: Link[];
};

type Props = {
  ingredients: Ingredient[];
  onSaved: (ingredient: Ingredient) => void;
};

const compatibleUnits: Record<string, string[]> = {
  kg: ["kg", "g"],
  g: ["kg", "g"],
  L: ["L", "ml"],
  ml: ["L", "ml"],
  piece: ["piece"],
};

const field = "w-full rounded-lg border border-gray-300 p-3";

export default function SupplierLinks({ ingredients, onSaved }: Props) {
  const [suppliers, setSuppliers] = useState<{ id: string; name: string }[]>([]);
  const [ingredientId, setIngredientId] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [price, setPrice] = useState("");
  const [packSize, setPackSize] = useState("");
  const [packUnit, setPackUnit] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const ingredient = ingredients.find((item) => item.id === ingredientId);
  const unitOptions = ingredient ? compatibleUnits[ingredient.unit] ?? [] : [];
  const selectedUnit = unitOptions.includes(packUnit)
    ? packUnit
    : ingredient?.unit ?? "";

  useEffect(() => {
    async function loadSuppliers() {
      try {
        const response = await fetch("/api/suppliers", { cache: "no-store" });
        if (!response.ok) throw new Error();
        const data = await response.json();
        setSuppliers(Array.isArray(data) ? data : data.suppliers ?? []);
      } catch {
        setError("Could not load suppliers.");
      }
    }

    void loadSuppliers();
  }, []);

  async function send(url: string, options: RequestInit) {
    setSaving(true);
    setError("");

    try {
      const response = await fetch(url, options);
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Something went wrong.");
      }

      onSaved(result);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      return false;
    } finally {
      setSaving(false);
    }
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const saved = await send(`/api/ingredients/${ingredientId}/suppliers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        supplierId,
        purchasePrice: price,
        packSize,
        packUnit: selectedUnit,
      }),
    });

    if (saved) {
      setSupplierId("");
      setPrice("");
      setPackSize("");
    }
  }

  return (
    <section className="mb-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <h2 className="mb-2 text-lg font-semibold">Supplier prices</h2>
      <p className="mb-5 text-sm text-gray-500">
        Choosing a linked supplier again updates its price and pack size.
      </p>

      <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
        <label className="text-sm font-medium">
          Ingredient
          <select required value={ingredientId} className={field}
            onChange={(e) => { setIngredientId(e.target.value); setPackUnit(""); setError(""); }}>
            <option value="">Select ingredient</option>
            {ingredients.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </label>

        <label className="text-sm font-medium">
          Supplier
          <select required value={supplierId} className={field}
            onChange={(e) => setSupplierId(e.target.value)}>
            <option value="">Select supplier</option>
            {suppliers.map((item) => (
              <option key={item.id} value={item.id}>{item.name}</option>
            ))}
          </select>
        </label>

        <label className="text-sm font-medium">
          Price per pack ($)
          <input type="number" required min="0.01" step="0.01" className={field}
            value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="text-sm font-medium">
            Pack size
            <input type="number" required min="0.001" step="0.001" className={field}
              value={packSize} onChange={(e) => setPackSize(e.target.value)} />
          </label>

          <label className="text-sm font-medium">
            Pack unit
            <select required value={selectedUnit} className={field}
              onChange={(e) => setPackUnit(e.target.value)}>
              {unitOptions.map((unit) => (
                <option key={unit} value={unit}>{unit}</option>
              ))}
            </select>
          </label>
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 sm:col-span-2">
            {error}
          </p>
        )}

        <button type="submit" disabled={saving}
          className="rounded-lg bg-green-700 px-6 py-3 font-medium text-white hover:bg-green-800 disabled:opacity-50 sm:col-span-2 sm:justify-self-start">
          {saving ? "Saving..." : "Save supplier price"}
        </button>
      </form>

      {ingredient?.suppliers?.map((link) => (
        <div key={link.id}
          className="mt-4 flex justify-between gap-3 border-t border-gray-100 pt-4 text-sm">
          <span>
            {link.supplier.name}: ${Number(link.purchasePrice).toFixed(2)} for{" "}
            {Number(link.packSize)} {link.packUnit}
          </span>
          <button type="button" disabled={saving}
            className="font-medium text-red-600 hover:underline"
            onClick={() =>
              send(
                `/api/ingredients/${ingredient.id}/suppliers?supplierId=${link.supplierId}`,
                { method: "DELETE" }
              )
            }>
            Remove
          </button>
        </div>
      ))}
    </section>
  );
}