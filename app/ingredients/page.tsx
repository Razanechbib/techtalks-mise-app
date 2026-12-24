"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import SupplierLinks from "./SupplierLinks";

type Ingredient = {
  id: string;
  name: string;
  unit: string;
  suppliers?: {
    id: string;
    supplierId: string;
    purchasePrice: string | number;
    packSize: string | number;
    packUnit: string;
    supplier: { id: string; name: string };
  }[];
};

const units = [
  { value: "kg", label: "Kilogram (kg)" },
  { value: "g", label: "Gram (g)" },
  { value: "L", label: "Liter (L)" },
  { value: "ml", label: "Milliliter (ml)" },
  { value: "piece", label: "Piece" },
];

export default function IngredientsPage() {
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("kg");
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadIngredients() {
      try {
        const response = await fetch("/api/ingredients", {
          signal: controller.signal,
          cache: "no-store",
        });

        if (!response.ok) {
          throw new Error("Could not load ingredients.");
        }

        const data = await response.json();
        setIngredients(Array.isArray(data) ? data : data.ingredients ?? []);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError("Could not load ingredients from the database.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadIngredients();
    return () => controller.abort();
  }, []);

  const filteredIngredients = useMemo(() => {
    return ingredients
      .filter((item) =>
        item.name.toLowerCase().includes(search.trim().toLowerCase())
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [ingredients, search]);

  function resetForm() {
    setName("");
    setUnit("kg");
    setEditingId(null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const trimmedName = name.trim();

    if (!trimmedName) {
      setError("Ingredient name is required.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const url = editingId
        ? `/api/ingredients/${editingId}`
        : "/api/ingredients";

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: trimmedName, unit }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Could not save ingredient.");
      }

      if (editingId) {
        setIngredients((previous) =>
          previous.map((item) => (item.id === editingId ? result : item))
        );
        setSuccess("Ingredient updated successfully.");
      } else {
        setIngredients((previous) => [...previous, result]);
        setSuccess("Ingredient added successfully.");
      }

      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(ingredient: Ingredient) {
    setName(ingredient.name);
    setUnit(ingredient.unit);
    setEditingId(ingredient.id);
    setError("");
    setSuccess("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Are you sure you want to delete this ingredient?")) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/ingredients/${id}`, {
        method: "DELETE",
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(result.error || "Could not delete ingredient.");
      }

      setIngredients((previous) => previous.filter((item) => item.id !== id));
      setSuccess("Ingredient deleted successfully.");

      if (editingId === id) {
        resetForm();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not delete ingredient."
      );
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-10 text-gray-900">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8">
          <p className="mb-2 text-sm font-medium text-green-700">
            Mise / Management
          </p>
          <h1 className="text-3xl font-bold tracking-tight">Ingredients</h1>
          <p className="mt-2 text-gray-600">
            Manage your ingredients and measurement units.
          </p>
        </header>

        <section className="mb-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-gray-500">Total Ingredients</p>
          <p className="mt-2 text-3xl font-bold text-green-700">
            {loading ? "..." : ingredients.length}
          </p>
        </section>

        <section className="mb-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold">
            {editingId ? "Edit Ingredient" : "Add New Ingredient"}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium">
                Ingredient Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError("");
                  setSuccess("");
                }}
                placeholder="Enter ingredient name"
                className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-green-600"
                required
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium">
                Measurement Unit
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full rounded-lg border border-gray-300 p-3"
              >
                {units.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            {error && (
              <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}

            {success && (
              <p className="rounded-lg bg-green-50 p-3 text-sm text-green-700">
                {success}
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={loading || saving}
                className="rounded-lg bg-green-700 px-6 py-3 font-medium text-white hover:bg-green-800 disabled:opacity-50"
              >
                {saving
                  ? "Saving..."
                  : editingId
                    ? "Save Changes"
                    : "Add Ingredient"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-gray-300 px-6 py-3"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <SupplierLinks
          ingredients={ingredients}
          onSaved={(saved) =>
            setIngredients((previous) =>
              previous.map((item) => (item.id === saved.id ? saved : item))
            )
          }
        />

        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-6 py-5">
            <h2 className="text-lg font-semibold">Ingredient List</h2>
            <p className="mt-1 text-sm text-gray-500">
              Manage your restaurant ingredients.
            </p>
          </div>

          <div className="border-b border-gray-100 p-5">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ingredients..."
              className="w-full rounded-lg border border-gray-300 p-3"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-6 py-4">Ingredient</th>
                  <th className="px-6 py-4">Unit</th>
                  <th className="px-6 py-4">Suppliers</th>
                  <th className="px-6 py-4">Actions</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center">
                      Loading ingredients...
                    </td>
                  </tr>
                ) : filteredIngredients.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-12 text-center">
                      {search ? "No matching ingredients." : "No ingredients yet."}
                    </td>
                  </tr>
                ) : (
                  filteredIngredients.map((ingredient) => (
                    <tr key={ingredient.id} className="border-t border-gray-100">
                      <td className="px-6 py-4 font-medium">{ingredient.name}</td>
                      <td className="px-6 py-4">{ingredient.unit}</td>
                      <td className="px-6 py-4">
                        {ingredient.suppliers?.length
                          ? ingredient.suppliers
                              .map((item) => item.supplier.name)
                              .join(", ")
                          : "No suppliers"}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-3">
                          <Link
                            href={`/ingredients/${ingredient.id}/price-history`}
                            className="font-medium text-green-700 hover:underline"
                          >
                            History
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleEdit(ingredient)}
                            className="font-medium text-blue-600 hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(ingredient.id)}
                            className="font-medium text-red-600 hover:underline"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="border-t border-gray-100 px-6 py-4 text-sm text-gray-500">
            Showing {filteredIngredients.length} of {ingredients.length} ingredients
          </div>
        </section>
      </div>
    </main>
  );
}