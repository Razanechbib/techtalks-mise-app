
type Ingredient = {
  id: string;
  name: string;
  unit: string;
  supplier: string;
  purchasePrice: number;
};

export default function IngredientsPage() {
  const ingredients: Ingredient[] = [];

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-10 text-gray-900">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8">
          <p className="mb-2 text-sm font-medium text-green-700">
            Mise / Management
          </p>

          <h1 className="text-3xl font-bold tracking-tight">
            Ingredients
          </h1>

          <p className="mt-2 text-gray-600">
            Manage your ingredients, suppliers, units, and purchase prices.
          </p>
        </header>

        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-6 py-5">
            <h2 className="text-lg font-semibold">Ingredient list</h2>
            <p className="mt-1 text-sm text-gray-500">
              View and manage the ingredients used in your recipes.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-6 py-4 font-semibold">Ingredient</th>
                  <th className="px-6 py-4 font-semibold">Unit</th>
                  <th className="px-6 py-4 font-semibold">Supplier</th>
                  <th className="px-6 py-4 font-semibold">Purchase price</th>
                </tr>
              </thead>

              <tbody>
                {ingredients.length === 0 ? (
                  <tr>
                    <td
                      colSpan={4}
                      className="px-6 py-16 text-center"
                    >
                      <p className="font-medium text-gray-700">
                        No ingredients yet
                      </p>
                      <p className="mt-2 text-sm text-gray-500">
                        Ingredients will appear here once they are added.
                      </p>
                    </td>
                  </tr>
                ) : (
                  ingredients.map((ingredient) => (
                    <tr
                      key={ingredient.id}
                      className="border-t border-gray-100"
                    >
                      <td className="px-6 py-4 font-medium">
                        {ingredient.name}
                      </td>
                      <td className="px-6 py-4">{ingredient.unit}</td>
                      <td className="px-6 py-4">{ingredient.supplier}</td>
                      <td className="px-6 py-4">
                        {ingredient.purchasePrice}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}
