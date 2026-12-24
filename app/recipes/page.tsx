"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type Recipe = {
  id: string;
  name: string;
  description: string | null;
  yield: number;
  items: unknown[];
};

type RecipeCost = {
  totalCost: number;
  costPerPortion: number;
};

export default function RecipesPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [costs, setCosts] = useState<
    Record<string, RecipeCost>
  >({});

  const [costLoading, setCostLoading] = useState<
    Record<string, boolean>
  >({});

  useEffect(() => {
    fetch("/api/recipes")
      .then(async (res) => {
        const result = await res.json();

        if (!res.ok) {
          throw new Error(result.message);
        }

        setRecipes(result.data);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function deleteRecipe(id: string) {
    if (!window.confirm("Delete this recipe?")) {
      return;
    }

    setError("");

    try {
      const res = await fetch(`/api/recipes/${id}`, {
        method: "DELETE",
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.message || "Delete failed");
      }

      setRecipes((previous) =>
        previous.filter((recipe) => recipe.id !== id)
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Delete failed"
      );
    }
  }

  async function loadCost(id: string) {
    setError("");

    setCostLoading((previous) => ({
      ...previous,
      [id]: true,
    }));

    setCosts((previous) => {
      const updated = { ...previous };
      delete updated[id];
      return updated;
    });

    try {
      const res = await fetch(`/api/recipes/${id}/cost`, {
        cache: "no-store",
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.message || "Costing failed");
      }

      setCosts((previous) => ({
        ...previous,
        [id]: result.data,
      }));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Costing failed"
      );
    } finally {
      setCostLoading((previous) => ({
        ...previous,
        [id]: false,
      }));
    }
  }

  return (
    <main className="p-8">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold">Recipes</h1>

        <Link
          href="/recipes/new"
          className="bg-green-700 text-white px-4 py-2 rounded"
        >
          + New Recipe
        </Link>
      </div>

      {loading && <p>Loading recipes...</p>}

      {error && (
        <p className="text-red-600 mb-4">{error}</p>
      )}

      {!loading && !error && recipes.length === 0 && (
        <p>No recipes found.</p>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {recipes.map((recipe) => (
          <div
            key={recipe.id}
            className="border rounded-lg p-5"
          >
            <h2 className="text-xl font-semibold">
              {recipe.name}
            </h2>

            <p>{recipe.description}</p>
            <p>Portions: {recipe.yield}</p>
            <p>Ingredients: {recipe.items.length}</p>

            <button
              onClick={() => loadCost(recipe.id)}
              disabled={costLoading[recipe.id]}
              className="bg-green-700 text-white px-4 py-2 rounded mt-3 disabled:opacity-50"
            >
              {costLoading[recipe.id]
                ? "Calculating..."
                : "Calculate Cost"}
            </button>

            {costs[recipe.id] && (
              <div className="mt-3 border rounded p-3">
                <p className="font-semibold">
                  Total Cost: $
                  {costs[recipe.id].totalCost.toFixed(2)}
                </p>

                <p className="font-semibold text-green-700">
                  Cost per Portion: $
                  {costs[recipe.id].costPerPortion.toFixed(2)}
                </p>
              </div>
            )}

            <div className="flex gap-3 mt-4">
              <Link
                href={`/recipes/${recipe.id}/edit`}
                className="bg-blue-600 text-white px-4 py-2 rounded"
              >
                Edit
              </Link>

              <button
                onClick={() => deleteRecipe(recipe.id)}
                className="bg-red-600 text-white px-4 py-2 rounded"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}