
import { Suspense } from "react";
import prisma from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";

type Props = {
  params: Promise<{ id: string }>;
};

async function RecipeDetailsContent({ params }: Props) {
  const { id } = await params;

  const recipe = await prisma.recipe.findUnique({
    where: { id },
    include: {
      items: {
        include: {
          ingredient: true,
          subRecipe: true,
        },
      },
    },
  });

  if (!recipe) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-10 text-gray-900">
      <div className="mx-auto max-w-5xl">

        <Link
          href="/recipes"
          className="mb-6 inline-block text-sm font-medium text-green-700 hover:underline"
        >
          &larr; Back to Recipes
        </Link>

        <header className="mb-8">
          <p className="text-sm font-medium text-green-700">
            Mise / Management
          </p>

          <h1 className="mt-2 text-3xl font-bold">
            {recipe.name}
          </h1>

          <p className="mt-2 text-gray-600">
            {recipe.description || "No description available."}
          </p>
        </header>

        <section className="mb-6 rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-xl font-semibold">
            Recipe Information
          </h2>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="text-sm text-gray-500">Recipe Name</p>
              <p className="font-semibold">{recipe.name}</p>
            </div>

            <div>
              <p className="text-sm text-gray-500">Yield</p>
              <p className="font-semibold">
                {Number(recipe.yield)} {recipe.yieldUnit}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-semibold">
            Recipe Ingredients
          </h2>

          {recipe.items.length === 0 ? (
            <p className="text-gray-500">
              No ingredients found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b bg-gray-50 text-sm text-gray-500">
                    <th className="p-3">Item</th>
                    <th className="p-3">Type</th>
                    <th className="p-3">Quantity</th>
                    <th className="p-3">Unit</th>
                  </tr>
                </thead>

                <tbody>
                  {recipe.items.map((item) => (
                    <tr key={item.id} className="border-b">
                      <td className="p-3 font-medium">
                        {item.ingredient?.name ||
                          item.subRecipe?.name ||
                          "Unknown item"}
                      </td>

                      <td className="p-3">
                        {item.ingredient
                          ? "Ingredient"
                          : item.subRecipe
                            ? "Sub-recipe"
                            : "Unknown"}
                      </td>

                      <td className="p-3">
                        {Number(item.quantity)}
                      </td>

                      <td className="p-3">{item.unit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="mt-6">
          <Link
            href="/recipes"
            className="inline-block rounded-lg bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800"
          >
            Back to Recipes
          </Link>
        </div>

      </div>
    </main>
  );
}

export default function RecipeDetailsPage({ params }: Props) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-gray-50 p-10">
          <div className="mx-auto max-w-5xl rounded-xl border bg-white p-6">
            Loading recipe details...
          </div>
        </main>
      }
    >
      <RecipeDetailsContent params={params} />
    </Suspense>
  );
}
