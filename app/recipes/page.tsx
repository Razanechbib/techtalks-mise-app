"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type Ingredient = {
  id: string;
  name: string;
  unit: string;
};

type Recipe = {
  id: string;
  name: string;
  description?: string | null;
  yield: number | string;
  yieldUnit: string;
  sellingPrice?: number | string | null;
  items?: Array<{
    id: string;
    quantity: number | string;
    unit: string;
    ingredient?: { name: string } | null;
    subRecipe?: { name: string } | null;
  }>;
};

type RecipeLine = {
  key: string;
  type: "ingredient" | "subRecipe";
  ingredientId: string;
  subRecipeId: string;
  quantity: string;
  unit: string;
};

type RecipeCost = {
  totalCost: number | string;
  costPerYield: number | string;
};

const newLine = (): RecipeLine => ({
  key: "initial-line",
  type: "ingredient",
  ingredientId: "",
  subRecipeId: "",
  quantity: "1",
  unit: "",
});

const amount = (value: number | string | null | undefined) =>
  Number(value ?? 0);

const money = (value: number | string | null | undefined) =>
  amount(value).toFixed(2);

export default function RecipesPage() {
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [costs, setCosts] = useState<Record<string, RecipeCost>>({});

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [recipeYield, setRecipeYield] = useState("1");
  const [yieldUnit, setYieldUnit] = useState("portion");
  const [sellingPrice, setSellingPrice] = useState("");
  const [lines, setLines] = useState<RecipeLine[]>([newLine()]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [recipesResponse, ingredientsResponse] = await Promise.all([
        fetch("/api/recipes"),
        fetch("/api/ingredients"),
      ]);

      if (!recipesResponse.ok || !ingredientsResponse.ok) {
        throw new Error("Could not load recipes or ingredients.");
      }

      const recipesData: Recipe[] = await recipesResponse.json();
      const ingredientsData: Ingredient[] =
        await ingredientsResponse.json();

      setRecipes(recipesData);
      setIngredients(ingredientsData);

      const costResults = await Promise.all(
        recipesData.map(async (recipe) => {
          try {
            const response = await fetch(
              `/api/recipes/${recipe.id}/cost`
            );

            if (!response.ok) return null;

            const data: RecipeCost = await response.json();
            return [recipe.id, data] as const;
          } catch {
            return null;
          }
        })
      );

      const nextCosts: Record<string, RecipeCost> = {};

      costResults.forEach((result) => {
        if (result) {
          nextCosts[result[0]] = result[1];
        }
      });

      setCosts(nextCosts);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "An unexpected error occurred."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const updateLine = (
    key: string,
    updates: Partial<RecipeLine>
  ) => {
    setLines((current) =>
      current.map((line) =>
        line.key === key ? { ...line, ...updates } : line
      )
    );
  };

  const addLine = () => {
  setLines((current) => [
    ...current,
    {
      key: crypto.randomUUID(),
      type: "ingredient",
      ingredientId: "",
      subRecipeId: "",
      quantity: "1",
      unit: "",
    },
  ]);
};  

  const removeLine = (key: string) => {
    setLines((current) =>
      current.length > 1
        ? current.filter((line) => line.key !== key)
        : current
    );
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!name.trim()) {
      setError("Recipe name is required.");
      return;
    }

    if (amount(recipeYield) <= 0) {
      setError("Yield must be greater than zero.");
      return;
    }

    if (sellingPrice && amount(sellingPrice) <= 0) {
      setError("Selling price must be greater than zero.");
      return;
    }

    const invalidLine = lines.some((line) => {
      const hasSelection =
        line.type === "ingredient"
          ? Boolean(line.ingredientId)
          : Boolean(line.subRecipeId);

      return (
        !hasSelection ||
        !line.unit.trim() ||
        amount(line.quantity) <= 0
      );
    });

    if (invalidLine) {
      setError(
        "Complete every item: select an ingredient or sub-recipe, quantity, and unit."
      );
      return;
    }

    const items = lines.map((line) => ({
      ingredientId:
        line.type === "ingredient" ? line.ingredientId : null,
      subRecipeId:
        line.type === "subRecipe" ? line.subRecipeId : null,
      quantity: Number(line.quantity),
      unit: line.unit.trim(),
    }));

    setSaving(true);

    try {
      const response = await fetch("/api/recipes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          yield: Number(recipeYield),
          yieldUnit: yieldUnit.trim(),
          sellingPrice: sellingPrice ? Number(sellingPrice) : null,
          items,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Could not create recipe.");
      }

      setSuccess("Recipe created successfully.");
      setName("");
      setDescription("");
      setRecipeYield("1");
      setYieldUnit("portion");
      setSellingPrice("");
      setLines([newLine()]);

      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not create recipe."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto max-w-6xl space-y-8 p-6">
      <div>
        <h1 className="text-3xl font-bold">Recipes</h1>
        <p className="mt-2 text-gray-500">
          Create recipes, add ingredients and sub-recipes, and monitor costs.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-green-700">
          {success}
        </div>
      )}

      <section className="rounded-xl border bg-white p-6 shadow-sm">
        <h2 className="mb-6 text-xl font-semibold">Create a Recipe</h2>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Recipe Name *
              </label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full rounded-lg border p-3"
                placeholder="e.g. Chicken Burger"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Description
              </label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border p-3"
                placeholder="Optional description"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Recipe Yield *
              </label>
              <input
                type="number"
                min="0.001"
                step="0.001"
                value={recipeYield}
                onChange={(e) => setRecipeYield(e.target.value)}
                required
                className="w-full rounded-lg border p-3"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Yield Unit *
              </label>
              <input
                value={yieldUnit}
                onChange={(e) => setYieldUnit(e.target.value)}
                required
                className="w-full rounded-lg border p-3"
                placeholder="portion, piece, kg..."
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Selling Price per Yield Unit
              </label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                className="w-full rounded-lg border p-3"
                placeholder="e.g. 12.00"
              />
            </div>
          </div>

          <div>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-lg font-semibold">Recipe Items</h3>
              <button
                type="button"
                onClick={addLine}
                className="rounded-lg border border-blue-600 px-4 py-2 text-sm font-medium text-blue-600 hover:bg-blue-50"
              >
                + Add Item
              </button>
            </div>

            <div className="space-y-4">
              {lines.map((line, index) => (
                <div
                  key={line.key}
                  className="grid gap-3 rounded-lg border p-4 md:grid-cols-12"
                >
                  <div className="md:col-span-2">
                    <label className="mb-1 block text-xs font-medium">
                      Item Type
                    </label>
                    <select
                      value={line.type}
                      onChange={(e) =>
                        updateLine(line.key, {
                          type: e.target.value as RecipeLine["type"],
                          ingredientId: "",
                          subRecipeId: "",
                          unit: "",
                        })
                      }
                      className="w-full rounded-lg border p-2"
                    >
                      <option value="ingredient">Ingredient</option>
                      <option value="subRecipe">Sub-recipe</option>
                    </select>
                  </div>

                  <div className="md:col-span-5">
                    <label className="mb-1 block text-xs font-medium">
                      {line.type === "ingredient"
                        ? "Ingredient"
                        : "Sub-recipe"}
                    </label>

                    {line.type === "ingredient" ? (
                      <select
                        value={line.ingredientId}
                        onChange={(e) => {
                          const selected = ingredients.find(
                            (item) => item.id === e.target.value
                          );

                          updateLine(line.key, {
                            ingredientId: e.target.value,
                            unit: selected?.unit || line.unit,
                          });
                        }}
                        className="w-full rounded-lg border p-2"
                        required
                      >
                        <option value="">Select ingredient</option>
                        {ingredients.map((ingredient) => (
                          <option key={ingredient.id} value={ingredient.id}>
                            {ingredient.name}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <select
                        value={line.subRecipeId}
                        onChange={(e) => {
                          const selected = recipes.find(
                            (recipe) => recipe.id === e.target.value
                          );

                          updateLine(line.key, {
                            subRecipeId: e.target.value,
                            unit: selected?.yieldUnit || line.unit,
                          });
                        }}
                        className="w-full rounded-lg border p-2"
                        required
                      >
                        <option value="">Select sub-recipe</option>
                        {recipes.map((recipe) => (
                          <option key={recipe.id} value={recipe.id}>
                            {recipe.name}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>

                  <div className="md:col-span-2">
                    <label className="mb-1 block text-xs font-medium">
                      Quantity
                    </label>
                    <input
                      type="number"
                      min="0.001"
                      step="0.001"
                      value={line.quantity}
                      onChange={(e) =>
                        updateLine(line.key, { quantity: e.target.value })
                      }
                      required
                      className="w-full rounded-lg border p-2"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="mb-1 block text-xs font-medium">
                      Unit
                    </label>
                    <input
                      value={line.unit}
                      onChange={(e) =>
                        updateLine(line.key, { unit: e.target.value })
                      }
                      required
                      placeholder="g, kg, piece..."
                      className="w-full rounded-lg border p-2"
                    />
                  </div>

                  <div className="flex items-end md:col-span-1">
                    <button
                      type="button"
                      onClick={() => removeLine(line.key)}
                      disabled={lines.length === 1}
                      title="Remove item"
                      className="w-full rounded-lg border border-red-200 px-2 py-2 text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      ×
                    </button>
                  </div>

                  <p className="text-xs text-gray-400 md:col-span-12">
                    Item {index + 1}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-blue-600 px-6 py-3 font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Create Recipe"}
          </button>
        </form>
      </section>

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold">Recipe List</h2>
          <p className="text-sm text-gray-500">
            Recipe costs are calculated using the available purchase prices.
          </p>
        </div>

        {loading ? (
          <p className="text-gray-500">Loading recipes...</p>
        ) : recipes.length === 0 ? (
          <div className="rounded-xl border bg-white p-8 text-center text-gray-500">
            No recipes found. Create your first recipe above.
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {recipes.map((recipe) => {
              const cost = costs[recipe.id];
              const price = amount(recipe.sellingPrice);
              const costPerYield = amount(cost?.costPerYield);
              const foodCost =
                price > 0 && cost
                  ? (costPerYield / price) * 100
                  : null;

              return (
                <article
                  key={recipe.id}
                  className="space-y-4 rounded-xl border bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-lg font-semibold">
                        {recipe.name}
                      </h3>
                      {recipe.description && (
                        <p className="mt-1 text-sm text-gray-500">
                          {recipe.description}
                        </p>
                      )}
                    </div>

                    <span className="rounded-full bg-gray-100 px-3 py-1 text-xs">
                      {recipe.items?.length ?? 0} items
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-sm">
                    <div className="rounded-lg bg-gray-50 p-3">
                      <p className="text-gray-500">Yield</p>
                      <p className="font-semibold">
                        {recipe.yield} {recipe.yieldUnit}
                      </p>
                    </div>

                    <div className="rounded-lg bg-gray-50 p-3">
                      <p className="text-gray-500">Selling Price / Unit</p>
                      <p className="font-semibold">
                        {recipe.sellingPrice != null
                          ? money(recipe.sellingPrice)
                          : "Not set"}
                      </p>
                    </div>

                    <div className="rounded-lg bg-gray-50 p-3">
                      <p className="text-gray-500">Total Recipe Cost</p>
                      <p className="font-semibold">
                        {cost ? money(cost.totalCost) : "Unavailable"}
                      </p>
                    </div>

                    <div className="rounded-lg bg-gray-50 p-3">
                      <p className="text-gray-500">Cost per Yield Unit</p>
                      <p className="font-semibold">
                        {cost ? money(cost.costPerYield) : "Unavailable"}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-lg border p-3">
                    <p className="text-sm text-gray-500">
                      Food Cost Percentage
                    </p>
                    <p className="text-2xl font-bold">
                      {foodCost !== null
                        ? `${foodCost.toFixed(2)}%`
                        : "—"}
                    </p>
                    {foodCost !== null && (
                      <p className="mt-1 text-xs text-gray-500">
                        Cost per yield unit ÷ selling price per yield unit × 100
                      </p>
                    )}
                  </div>

                  <a
                    href={`/recipes/${recipe.id}`}
                    className="inline-block text-sm font-medium text-blue-600 hover:underline"
                  >
                    View Recipe Details →
                  </a>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

