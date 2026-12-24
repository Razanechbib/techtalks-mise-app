"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

type Ingredient = {
  id: string;
  name: string;
  unit: string;
};

type RecipeItem = {
  ingredientId: string;
  quantity: number;
  unit: string;
};

export default function EditRecipePage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [recipeYield, setRecipeYield] = useState(1);
  const [items, setItems] = useState<RecipeItem[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [recipeRes, ingredientRes] = await Promise.all([
          fetch(`/api/recipes/${id}`),
          fetch("/api/ingredients"),
        ]);

        const recipeResult = await recipeRes.json();
        const ingredientResult = await ingredientRes.json();

        if (!recipeRes.ok || !ingredientRes.ok) {
          throw new Error("Failed to load data");
        }

        const recipe = recipeResult.data;

        const list = Array.isArray(ingredientResult)
          ? ingredientResult
          : ingredientResult.data ?? ingredientResult.ingredients;

        if (!Array.isArray(list)) {
          throw new Error("Invalid ingredients response");
        }

        setIngredients(list);
        setName(recipe.name);
        setDescription(recipe.description ?? "");
        setRecipeYield(recipe.yield);

        setItems(
          recipe.items.map(
            (item: {
              ingredientId: string;
              quantity: string | number;
              unit: string;
            }) => ({
              ingredientId: item.ingredientId,
              quantity: Number(item.quantity),
              unit: item.unit,
            })
          )
        );

        setLoading(false);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Loading failed"
        );
      }
    }

    void loadData();
  }, [id]);

  function updateItem(
    index: number,
    changes: Partial<RecipeItem>
  ) {
    setItems(previous =>
      previous.map((item, i) =>
        i === index ? { ...item, ...changes } : item
      )
    );
  }

  async function saveRecipe() {
    setSaving(true);
    setError("");

    try {
      const res = await fetch(`/api/recipes/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          description,
          yield: recipeYield,
          items,
        }),
      });

      const result = await res.json();

      if (!res.ok) {
        throw new Error(result.message || "Update failed");
      }

      router.push("/recipes");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Update failed"
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="p-8">{error || "Loading..."}</p>;
  }

  return (
    <main className="max-w-3xl mx-auto p-8">
      <Link href="/recipes">← Back to Recipes</Link>

      <h1 className="text-3xl font-bold my-6">
        Edit Recipe
      </h1>

      <form
        className="space-y-5"
        onSubmit={e => {
          e.preventDefault();
          void saveRecipe();
        }}
      >
        <label className="block">
          Recipe Name
          <input
            className="border rounded p-3 w-full"
            value={name}
            onChange={e => setName(e.target.value)}
            required
          />
        </label>

        <label className="block">
          Description
          <textarea
            className="border rounded p-3 w-full"
            value={description}
            onChange={e => setDescription(e.target.value)}
          />
        </label>

        <label className="block">
          Number of Portions
          <input
            type="number"
            min="1"
            step="1"
            className="border rounded p-3 w-full"
            value={recipeYield}
            onChange={e =>
              setRecipeYield(Number(e.target.value))
            }
            required
          />
        </label>

        <h2 className="text-xl font-bold">Ingredients</h2>

        {items.map((item, index) => (
          <div key={index} className="flex gap-2 flex-wrap">
            <select
              className="border rounded p-2 flex-1"
              value={item.ingredientId}
              required
              onChange={e => {
                const ingredient = ingredients.find(
                  i => i.id === e.target.value
                );

                updateItem(index, {
                  ingredientId: e.target.value,
                  unit: ingredient?.unit || "",
                });
              }}
            >
              <option value="">Select ingredient</option>

              {ingredients.map(ingredient => (
                <option
                  key={ingredient.id}
                  value={ingredient.id}
                >
                  {ingredient.name}
                </option>
              ))}
            </select>

            <input
              aria-label="Quantity"
              type="number"
              min="0.001"
              step="0.001"
              className="border rounded p-2 w-28"
              value={item.quantity}
              required
              onChange={e =>
                updateItem(index, {
                  quantity: Number(e.target.value),
                })
              }
            />

            <input
              aria-label="Unit"
              className="border rounded p-2 w-20"
              value={item.unit}
              readOnly
            />

            <button
              type="button"
              className="text-red-600"
              onClick={() =>
                setItems(items.filter((_, i) => i !== index))
              }
            >
              Remove
            </button>
          </div>
        ))}

        <button
          type="button"
          className="border rounded px-4 py-2"
          onClick={() =>
            setItems([
              ...items,
              { ingredientId: "", quantity: 1, unit: "" },
            ])
          }
        >
          + Add Ingredient
        </button>

        {error && <p className="text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={saving || items.length === 0}
          className="block bg-green-700 text-white px-6 py-3 rounded disabled:opacity-50"
        >
          {saving ? "Saving..." : "Update Recipe"}
        </button>
      </form>
    </main>
  );
}
