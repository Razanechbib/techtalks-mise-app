
"use client";

import { useMemo, useState } from "react";

type Ingredient = {
  id: string;
  name: string;
  unit: string;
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
  const [searchTerm, setSearchTerm] = useState("");
  const [filterUnit, setFilterUnit] = useState("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const filteredIngredients = useMemo(() => {
    return ingredients
      .filter((item) =>
        item.name.toLowerCase().includes(searchTerm.trim().toLowerCase())
      )
      .filter((item) =>
        filterUnit === "all" || item.unit === filterUnit
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [ingredients, searchTerm, filterUnit]);

  function resetForm() {
    setName("");
    setUnit("kg");
    setEditingId(null);
    setError("");
  }

  function clearFilters() {
    setSearchTerm("");
    setFilterUnit("all");
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const trimmedName = name.trim();

    if (!trimmedName) {
      setError("Ingredient name is required.");
      return;
    }

    const duplicate = ingredients.some(
      (item) =>
        item.name.trim().toLowerCase() === trimmedName.toLowerCase() &&
        item.id !== editingId
    );

    if (duplicate) {
      setError("This ingredient already exists.");
      return;
    }

    if (editingId) {
      setIngredients((previous) =>
        previous.map((item) =>
          item.id === editingId
            ? { ...item, name: trimmedName, unit }
            : item
        )
      );
    } else {
      setIngredients((previous) => [
        ...previous,
        {
          id: crypto.randomUUID(),
          name: trimmedName,
          unit,
        },
      ]);
    }

    resetForm();
  }

  function handleEdit(ingredient: Ingredient) {
    setName(ingredient.name);
    setUnit(ingredient.unit);
    setEditingId(ingredient.id);
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function handleDelete(id: string) {
    if (!window.confirm("Are you sure you want to delete this ingredient?")) {
      return;
    }

    setIngredients((previous) =>
      previous.filter((item) => item.id !== id)
    );

    if (editingId === id) resetForm();
  }

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-10 text-gray-900">
      <div className="mx-auto max-w-5xl">

        <header className="mb-8">
          <p className="mb-2 text-sm font-medium text-green-700">
            Mise / Management
          </p>
          <h1 className="text-3xl font-bold tracking-tight">
            Ingredients
          </h1>
          <p className="mt-2 text-gray-600">
            Manage your ingredients and measurement units.
          </p>
        </header>

        {/* Total Ingredients */}
        <section className="mb-6 rounded-xl border bg-white p-6 shadow-sm">
          <p className="text-sm font-medium text-gray-500">
            Total Ingredients
          </p>
          <p className="mt-2 text-3xl font-bold text-green-700">
            {ingredients.length}
          </p>
        </section>

        {/* Add / Edit Form */}
        <section className="mb-8 rounded-xl border bg-white p-6 shadow-sm">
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
                }}
                placeholder="Enter ingredient name"
                className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-green-600"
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

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                className="rounded-lg bg-green-700 px-6 py-3 font-medium text-white hover:bg-green-800"
              >
                {editingId ? "Save Changes" : "Add Ingredient"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border px-6 py-3"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        {/* Ingredient List */}
        <section className="overflow-hidden rounded-xl border bg-white shadow-sm">
          <div className="border-b px-6 py-5">
            <h2 className="text-lg font-semibold">Ingredient List</h2>
            <p className="mt-1 text-sm text-gray-500">
              Manage your restaurant ingredients.
            </p>
          </div>

          {/* Search and Filter */}
          <div className="flex flex-wrap gap-3 border-b p-5">
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search ingredients..."
              className="min-w-[200px] flex-1 rounded-lg border border-gray-300 p-3"
            />

            <select
              value={filterUnit}
              onChange={(e) => setFilterUnit(e.target.value)}
              className="rounded-lg border border-gray-300 p-3"
            >
              <option value="all">All Units</option>
              {units.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={clearFilters}
              className="rounded-lg border border-gray-300 px-5 py-3 hover:bg-gray-50"
            >
              Clear
            </button>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-6 py-4">Ingredient</th>
                  <th className="px-6 py-4">Unit</th>
                  <th className="px-6 py-4">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredIngredients.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-6 py-12 text-center">
                      <p className="font-medium text-gray-700">
                        {ingredients.length === 0
                          ? "No ingredients yet"
                          : "No matching ingredients"}
                      </p>
                      <p className="mt-2 text-gray-500">
                        {ingredients.length === 0
                          ? "Add your first ingredient above."
                          : "Try changing your search or filter."}
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredIngredients.map((ingredient) => (
                    <tr key={ingredient.id} className="border-t border-gray-100">
                      <td className="px-6 py-4 font-medium">
                        {ingredient.name}
                      </td>
                      <td className="px-6 py-4">{ingredient.unit}</td>
                      <td className="px-6 py-4">
                        <div className="flex gap-3">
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

          <div className="border-t px-6 py-4 text-sm text-gray-500">
            Showing {filteredIngredients.length} of {ingredients.length} ingredients
          </div>
        </section>
      </div>
    </main>
  );
}
