"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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

export default function NewRecipePage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [recipeYield, setRecipeYield] = useState(1);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [items, setItems] = useState<RecipeItem[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/ingredients")
      .then(async (res) => {
        const result = await res.json();

        if (!res.ok) {
          throw new Error(result.message);
        }

        const list = Array.isArray(result)
  ? result
  : result.data ?? result.ingredients;

if (!Array.isArray(list)) {
  throw new Error("Invalid ingredients response");
}

setIngredients(list);

      })
      .catch((err) => setError(err.message));
  }, []);

  function addIngredient() {
    setItems([
      ...items,
      { ingredientId: "", quantity: 1, unit: "" },
    ]);
  }

  function updateItem(
    index: number,
    changes: Partial<RecipeItem>
  ) {
    setItems((previous) =>
      previous.map((item, i) =>
        i === index ? { ...item, ...changes } : item
      )
    );
  }

  async function saveRecipe() {
    setError("");
    setSaving(true);

    try {
      const res = await fetch("/api/recipes", {
        method: "POST",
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
        throw new Error(
          result.errors
            ?.map((e: { message: string }) => e.message)
            .join(", ") || result.message
        );
      }

      router.push("/recipes");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="max-w-3xl mx-auto p-8">
      <Link href="/recipes">← Back to Recipes</Link>

      <h1 className="text-3xl font-bold my-6">
        Create Recipe
      </h1>

      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          void saveRecipe();
        }}
      >
        <div>
          <label>Recipe Name</label>
          <input
            className="border rounded p-3 w-full"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>

        <div>
          <label>Description</label>
          <textarea
            className="border rounded p-3 w-full"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div>
          <label>Number of Portions</label>
          <input
            type="number"
            min="1"
            step="1"
            className="border rounded p-3 w-full"
            value={recipeYield}
            onChange={(e) => setRecipeYield(Number(e.target.value))}
            required
          />
        </div>

        <h2 className="text-xl font-bold">Ingredients</h2>

        {items.map((item, index) => (
          <div key={index} className="flex gap-2 flex-wrap">
            <select
              className="border rounded p-2 flex-1"
              value={item.ingredientId}
              required
              onChange={(e) => {
                const ingredient = ingredients.find(
                  (i) => i.id === e.target.value
                );

                updateItem(index, {
                  ingredientId: e.target.value,
                  unit: ingredient?.unit || "",
                });
              }}
            >
              <option value="">Select ingredient</option>

              {ingredients.map((ingredient) => (
                <option
                  key={ingredient.id}
                  value={ingredient.id}
                >
                  {ingredient.name}
                </option>
              ))}
            </select>

            <input
              type="number"
              min="0.001"
              step="0.001"
              className="border rounded p-2 w-28"
              value={item.quantity}
              required
              onChange={(e) =>
                updateItem(index, {
                  quantity: Number(e.target.value),
                })
              }
            />

            <input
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
          onClick={addIngredient}
        >
          + Add Ingredient
        </button>

        {error && <p className="text-red-600">{error}</p>}

        <button
          type="submit"
          disabled={saving || items.length === 0}
          className="block bg-green-700 text-white px-6 py-3 rounded disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Recipe"}
        </button>
      </form>
    </main>
  );
}