"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";

type Recipe = {
  id: string;
  name: string;
  yield: number;
};

type DailySale = {
  id: string;
  recipeId: string;
  quantity: number;
  saleDate: string;
  recipe: Recipe;
};

function today() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function DailySalesPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [sales, setSales] = useState<DailySale[]>([]);
  const [recipeId, setRecipeId] = useState("");
  const [quantity, setQuantity] = useState("");
  const [saleDate, setSaleDate] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  async function loadSales() {
    const response = await fetch("/api/daily-sales");
    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error("Failed to load sales");
    }

    setSales(result.data);
  }

  useEffect(() => {
    async function loadData() {
      try {
        const response = await fetch("/api/recipes");
        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error("Failed to load recipes");
        }

        setRecipes(result.data);
        setSaleDate((current) => current || today());
        await loadSales();
      } catch {
        setError("Failed to load data. Please sign in and try again.");
      } finally {
        setLoading(false);
      }
    }

    void loadData();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setError("");
    setMessage("");

    const soldQuantity = Number(quantity);

    if (
      !recipeId ||
      !saleDate ||
      !Number.isInteger(soldQuantity) ||
      soldQuantity <= 0 ||
      soldQuantity > 2147483647
    ) {
      setError("Please enter valid sales information.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/daily-sales", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          recipeId,
          quantity: soldQuantity,
          saleDate,
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error("Failed to save sale.");
      }

      setMessage("Daily sale saved successfully!");
      setQuantity("");

      await loadSales();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl p-6">
      <h1 className="mb-2 text-3xl font-bold">
        Daily Sales
      </h1>

      <p className="mb-6 text-gray-500">
        Record daily dish sales and view sales history.
      </p>

      <form
        onSubmit={handleSubmit}
        className="mb-8 space-y-4 rounded-lg border p-6"
      >
        <h2 className="text-xl font-semibold">
          Record Daily Sale
        </h2>

        <div>
          <label className="mb-1 block font-medium">
            Recipe
          </label>

          <select
            value={recipeId}
            onChange={(e) => setRecipeId(e.target.value)}
            className="w-full rounded-md border p-2"
            required
          >
            <option value="">Select a recipe</option>

            {recipes.map((recipe) => (
              <option key={recipe.id} value={recipe.id}>
                {recipe.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block font-medium">
            Quantity Sold
          </label>

          <input
            type="number"
            min="1"
            max="2147483647"
            step="1"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="w-full rounded-md border p-2"
            required
          />
        </div>

        <div>
          <label className="mb-1 block font-medium">
            Sale Date
          </label>

          <input
            type="date"
            value={saleDate}
            onChange={(e) => setSaleDate(e.target.value)}
            className="w-full rounded-md border p-2"
            required
          />
        </div>

        <p className="text-sm text-gray-500">
          Saving the same recipe and date updates its daily total.
        </p>

        <button
          type="submit"
          disabled={saving || loading}
          className="rounded-md bg-green-600 px-5 py-2 text-white hover:bg-green-700 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Daily Sale"}
        </button>

        {message && (
          <p className="text-green-600">{message}</p>
        )}

        {error && (
          <p className="text-red-600">{error}</p>
        )}
      </form>

      <h2 className="mb-4 text-xl font-semibold">
        Sales History
      </h2>

      {loading ? (
        <p>Loading...</p>
      ) : sales.length === 0 ? (
        <p>No sales recorded yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse border">
            <thead>
              <tr className="bg-gray-100 text-gray-900">
                <th className="border p-3">Date</th>
                <th className="border p-3">Recipe</th>
                <th className="border p-3">Quantity Sold</th>
              </tr>
            </thead>

            <tbody>
              {sales.map((sale) => (
                <tr key={sale.id}>
                  <td className="border p-3">
                    {sale.saleDate.slice(0, 10)}
                  </td>

                  <td className="border p-3">
                    {sale.recipe.name}
                  </td>

                  <td className="border p-3">
                    {sale.quantity}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}