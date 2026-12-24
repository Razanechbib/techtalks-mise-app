"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

type HistoryItem = {
  id: string;
  purchasePrice: string | number;
  packSize: string | number;
  packUnit: string;
  effectiveDate: string;
  supplierIngredient: {
    id: string;
    supplier: { id: string; name: string };
  };
};

function PriceHistoryContent() {
  const params = useParams<{ id: string }>();
  const ingredientId = params?.id;

  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!ingredientId) return;
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(
          `/api/ingredients/${ingredientId}/suppliers/history`,
          { signal: controller.signal, cache: "no-store" }
        );

        if (!response.ok) {
          throw new Error("Could not load price history.");
        }

        const data = await response.json();
        setHistory(Array.isArray(data) ? data : []);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return;
        setError("Could not load price history.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [ingredientId]);

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-10 text-gray-900">
      <div className="mx-auto max-w-5xl">
        <header className="mb-8">
          <Link
            href="/ingredients"
            className="text-sm text-green-700 hover:underline"
          >
            ← Back to Ingredients
          </Link>
          <h1 className="mt-3 text-3xl font-bold tracking-tight">
            Price History
          </h1>
          <p className="mt-2 text-gray-600">
            Historical supplier prices for this ingredient.
          </p>
        </header>

        <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-6 py-4">Supplier</th>
                  <th className="px-6 py-4">Price</th>
                  <th className="px-6 py-4">Pack Size</th>
                  <th className="px-6 py-4">Pack Unit</th>
                  <th className="px-6 py-4">Effective Date</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center">
                      Loading price history...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-red-700">
                      {error}
                    </td>
                  </tr>
                ) : history.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center">
                      No price history yet.
                    </td>
                  </tr>
                ) : (
                  history.map((item) => (
                    <tr key={item.id} className="border-t border-gray-100">
                      <td className="px-6 py-4 font-medium">
                        {item.supplierIngredient.supplier.name}
                      </td>
                      <td className="px-6 py-4">
                        ${Number(item.purchasePrice).toFixed(2)}
                      </td>
                      <td className="px-6 py-4">
                        {Number(item.packSize)}
                      </td>
                      <td className="px-6 py-4">{item.packUnit}</td>
                      <td className="px-6 py-4">
                        {new Date(item.effectiveDate).toLocaleString()}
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

export default function PriceHistoryPage() {
  return (
    <Suspense fallback={<div className="p-10">Loading...</div>}>
      <PriceHistoryContent />
    </Suspense>
  );
}