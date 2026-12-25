"use client";

import { useEffect, useMemo, useState } from "react";

type StorageArea = {
  id: string;
  name: string;
  description?: string | null;
};

type Ingredient = {
  id: string;
  name: string;
  unit: string;
  storageAreaId?: string | null;
  storageArea?: StorageArea | null;
};

type StockCount = {
  id: string;
  ingredientId: string;
  quantity: string | number;
  unit: string;
  countedAt: string;
  countedBy?: string | null;
  notes?: string | null;
  ingredient: { id: string; name: string; unit: string };
};

const field = "w-full rounded-lg border border-gray-300 p-3 text-sm sm:text-base";

export default function InventoryPage() {
  const [areas, setAreas] = useState<StorageArea[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [counts, setCounts] = useState<StockCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [selectedIngredient, setSelectedIngredient] = useState<Ingredient | null>(null);
  const [quantity, setQuantity] = useState("");
  const [countedBy, setCountedBy] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const [newAreaName, setNewAreaName] = useState("");
  const [creatingArea, setCreatingArea] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [areasRes, ingsRes, countsRes] = await Promise.all([
          fetch("/api/storage-areas", { cache: "no-store" }),
          fetch("/api/ingredients", { cache: "no-store" }),
          fetch("/api/stock-counts", { cache: "no-store" }),
        ]);

        if (!areasRes.ok || !ingsRes.ok || !countsRes.ok) throw new Error();

        setAreas(await areasRes.json());
        const ingData = await ingsRes.json();
        setIngredients(Array.isArray(ingData) ? ingData : ingData.ingredients ?? []);
        setCounts(await countsRes.json());
      } catch {
        setError("Could not load inventory data.");
      } finally {
        setLoading(false);
      }
    }
    void load();
  }, []);

  const grouped = useMemo(() => {
    const map: Record<string, Ingredient[]> = {};
    for (const ing of ingredients) {
      const key = ing.storageArea?.name ?? "Unassigned";
      if (!map[key]) map[key] = [];
      map[key].push(ing);
    }
    return map;
  }, [ingredients]);

  const historyFor = (ingredientId: string) =>
    counts.filter((c) => c.ingredientId === ingredientId).slice(0, 5);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedIngredient) return;
    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch("/api/stock-counts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ingredientId: selectedIngredient.id,
          quantity,
          unit: selectedIngredient.unit,
          countedBy,
          notes,
        }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Failed to save.");
      setCounts((prev) => [result, ...prev]);
      setSuccess("Stock count saved successfully.");
      setQuantity("");
      setNotes("");
      setSelectedIngredient(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateArea(e: React.FormEvent) {
    e.preventDefault();
    if (!newAreaName.trim()) return;
    setCreatingArea(true);
    setError("");
    setSuccess("");
    try {
      const response = await fetch("/api/storage-areas", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newAreaName.trim() }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Failed to create area.");
      setAreas((prev) => [...prev, result]);
      setNewAreaName("");
      setSuccess("Storage area added.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setCreatingArea(false);
    }
  }

  async function handleAssignArea(ingredientId: string, storageAreaId: string) {
    setError("");
    setSuccess("");
    try {
      const response = await fetch(`/api/ingredients/${ingredientId}/storage-area`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storageAreaId: storageAreaId || null }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Failed to assign area.");
      setIngredients((prev) =>
        prev.map((i) => (i.id === ingredientId ? { ...i, ...result } : i))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  if (loading) {
    return <main className="p-10 text-center">Loading inventory...</main>;
  }

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-8 text-gray-900 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 sm:mb-8">
          <h1 className="text-2xl font-bold sm:text-3xl">Inventory</h1>
          <p className="mt-2 text-sm text-gray-600 sm:text-base">
            Enter actual stock quantities and view history.
          </p>
        </header>

        {error && (
          <p className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>
        )}
        {success && (
          <p className="mb-4 rounded-lg bg-green-50 p-3 text-sm text-green-700">{success}</p>
        )}

        {/* Stock Entry Form */}
        <section className="mb-8 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="mb-4 text-lg font-semibold">New Stock Count</h2>
          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
            <label className="text-sm font-medium">
              Ingredient
              <select
                required
                value={selectedIngredient?.id ?? ""}
                onChange={(e) =>
                  setSelectedIngredient(ingredients.find((i) => i.id === e.target.value) ?? null)
                }
                className={field}
              >
                <option value="">Select ingredient</option>
                {ingredients.map((ing) => (
                  <option key={ing.id} value={ing.id}>
                    {ing.name} ({ing.unit})
                  </option>
                ))}
              </select>
            </label>

            <label className="text-sm font-medium">
              Actual Quantity
              <input
                type="number"
                required
                min="0.001"
                step="0.001"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className={field}
              />
            </label>

            <label className="text-sm font-medium">
              Counted By (optional)
              <input
                type="text"
                value={countedBy}
                onChange={(e) => setCountedBy(e.target.value)}
                className={field}
                placeholder="Your name"
              />
            </label>

            <label className="text-sm font-medium">
              Notes (optional)
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={field}
              />
            </label>

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-green-700 px-6 py-3 font-medium text-white hover:bg-green-800 disabled:opacity-50 sm:col-span-2 sm:justify-self-start"
            >
              {saving ? "Saving..." : "Save Stock Count"}
            </button>
          </form>
        </section>

        {/* Storage Areas Management */}
        <section className="mb-8 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6">
          <h2 className="mb-4 text-lg font-semibold">Storage Areas</h2>
          <form onSubmit={handleCreateArea} className="mb-4 flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={newAreaName}
              onChange={(e) => setNewAreaName(e.target.value)}
              placeholder="Add new area (e.g., Fridge, Freezer)"
              className={field}
            />
            <button
              type="submit"
              disabled={creatingArea}
              className="rounded-lg bg-green-700 px-4 py-3 text-sm font-medium text-white hover:bg-green-800 disabled:opacity-50"
            >
              {creatingArea ? "..." : "Add Area"}
            </button>
          </form>
          {areas.length === 0 ? (
            <p className="text-sm text-gray-500">No storage areas yet.</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {areas.map((a) => (
                <li
                  key={a.id}
                  className="rounded-full bg-green-50 px-3 py-1 text-sm text-green-800"
                >
                  {a.name}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Grouped Ingredients */}
        {Object.keys(grouped).length === 0 ? (
          <p className="rounded-xl border bg-white p-8 text-center text-gray-500">
            No ingredients yet.
          </p>
        ) : (
          <div className="space-y-6">
            {Object.entries(grouped).map(([areaName, items]) => (
              <section
                key={areaName}
                className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-6"
              >
                <h2 className="mb-4 text-lg font-semibold">📍 {areaName}</h2>
                <div className="space-y-4">
                  {items.map((ing) => {
                    const history = historyFor(ing.id);
                    return (
                      <div
                        key={ing.id}
                        className="border-t border-gray-100 pt-4 first:border-0 first:pt-0"
                      >
                        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                          <div>
                            <p className="font-medium">{ing.name}</p>
                            <p className="text-sm text-gray-500">Unit: {ing.unit}</p>
                          </div>
                          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                            <select
                              value={ing.storageAreaId ?? ""}
                              onChange={(e) => handleAssignArea(ing.id, e.target.value)}
                              className="rounded-lg border border-gray-300 px-3 py-2 text-sm"
                            >
                              <option value="">Unassigned</option>
                              {areas.map((a) => (
                                <option key={a.id} value={a.id}>
                                  {a.name}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedIngredient(ing);
                                window.scrollTo({ top: 0, behavior: "smooth" });
                              }}
                              className="rounded-lg border border-green-700 px-4 py-2 text-sm text-green-700 hover:bg-green-50"
                            >
                              Count Now
                            </button>
                          </div>
                        </div>

                        {history.length > 0 && (
                          <div className="mt-3 rounded-lg bg-gray-50 p-3 text-xs sm:text-sm">
                            <p className="mb-2 font-medium text-gray-600">Recent counts:</p>
                            <ul className="space-y-1">
                              {history.map((h) => (
                                <li key={h.id} className="text-gray-700">
                                  {Number(h.quantity)} {h.unit} —{" "}
                                  {new Date(h.countedAt).toLocaleString()}
                                  {h.countedBy ? ` (by ${h.countedBy})` : ""}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
