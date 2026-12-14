
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Supplier = {
  id: string;
  name: string;
};

type Ingredient = {
  id: string;
  name: string;
  unit: string;
};

type Purchase = {
  id: string;
  invoiceNumber: string | null;
  purchaseDate: string;
  totalAmount: string | number;
  supplier: Supplier;
  items: {
    id: string;
    quantity: string | number;
    unit: string;
    unitPrice: string | number;
    totalPrice: string | number;
    ingredient: Ingredient;
  }[];
};

type PurchaseItemInput = {
  ingredientId: string;
  quantity: string;
  unit: string;
  unitPrice: string;
};

const emptyItem: PurchaseItemInput = {
  ingredientId: "",
  quantity: "",
  unit: "kg",
  unitPrice: "",
};

function getTodayDate() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export default function PurchasesPage() {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);

  const [supplierId, setSupplierId] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [notes, setNotes] = useState("");

  const [items, setItems] = useState<PurchaseItemInput[]>([
    { ...emptyItem },
  ]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Initialize date and load initial data
  useEffect(() => {
    setPurchaseDate(getTodayDate());

    let active = true;

    async function fetchData() {
      try {
        const [p, s, i] = await Promise.all([
          fetch("/api/purchases", { cache: "no-store" }),
          fetch("/api/suppliers", { cache: "no-store" }),
          fetch("/api/ingredients", { cache: "no-store" }),
        ]);

        if (!p.ok || !s.ok || !i.ok) {
          throw new Error("Failed to load purchase data.");
        }

        const [purchaseData, supplierData, ingredientData] =
          await Promise.all([
            p.json(),
            s.json(),
            i.json(),
          ]);

        if (!active) return;

        setPurchases(
          Array.isArray(purchaseData) ? purchaseData : []
        );

        setSuppliers(
          Array.isArray(supplierData) ? supplierData : []
        );

        setIngredients(
          Array.isArray(ingredientData)
            ? ingredientData
            : ingredientData.ingredients ?? []
        );
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load purchase data."
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void fetchData();

    return () => {
      active = false;
    };
  }, []);

  // Refresh purchase history
  async function refreshPurchases() {
    const response = await fetch("/api/purchases", {
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error("Failed to refresh purchase history.");
    }

    const data = await response.json();

    setPurchases(Array.isArray(data) ? data : []);
  }

  // Update purchase item
  function updateItem(
    index: number,
    field: keyof PurchaseItemInput,
    value: string
  ) {
    setItems((previous) =>
      previous.map((item, i) => {
        if (i !== index) return item;

        if (field === "ingredientId") {
          const ingredient = ingredients.find(
            (entry) => entry.id === value
          );

          return {
            ...item,
            ingredientId: value,
            unit: ingredient?.unit ?? "kg",
          };
        }

        return {
          ...item,
          [field]: value,
        };
      })
    );
  }

  // Add item
  function addItem() {
    setItems((previous) => [
      ...previous,
      { ...emptyItem },
    ]);
  }

  // Remove item
  function removeItem(index: number) {
    setItems((previous) =>
      previous.filter((_, i) => i !== index)
    );
  }

  // Calculate invoice total
  const totalAmount = useMemo(
    () =>
      items.reduce(
        (sum, item) =>
          sum +
          (Number(item.quantity) || 0) *
            (Number(item.unitPrice) || 0),
        0
      ),
    [items]
  );

  // Reset form
  function resetForm() {
    setSupplierId("");
    setInvoiceNumber("");
    setPurchaseDate(getTodayDate());
    setNotes("");
    setItems([{ ...emptyItem }]);
  }

  // Create purchase invoice
  async function handleSubmit(
    e: React.FormEvent<HTMLFormElement>
  ) {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!supplierId) {
      setError("Please select a supplier.");
      return;
    }

    if (!purchaseDate) {
      setError("Please select a purchase date.");
      return;
    }

    if (items.length === 0) {
      setError("Please add at least one purchase item.");
      return;
    }

    const invalidItem = items.some(
      (item) =>
        !item.ingredientId ||
        !item.quantity ||
        !Number.isFinite(Number(item.quantity)) ||
        Number(item.quantity) <= 0 ||
        !item.unit.trim() ||
        item.unitPrice === "" ||
        !Number.isFinite(Number(item.unitPrice)) ||
        Number(item.unitPrice) < 0
    );

    if (invalidItem) {
      setError(
        "Please complete all purchase item fields correctly."
      );
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/purchases", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          supplierId,
          invoiceNumber,
          purchaseDate,
          notes,
          items,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.error || "Failed to create purchase."
        );
      }

      await refreshPurchases();

      resetForm();

      setSuccess(
        "Purchase invoice created successfully!"
      );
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
    <main className="min-h-screen bg-gray-50 px-6 py-10 text-gray-900">
      <div className="mx-auto max-w-6xl">

        {/* Header */}
        <header className="mb-8">
          <p className="mb-2 text-sm font-medium text-green-700">
            Mise / Management
          </p>

          <h1 className="text-3xl font-bold">
            Purchases
          </h1>

          <p className="mt-2 text-gray-600">
            Manage supplier invoices and purchase costs.
          </p>
        </header>

        {/* Statistics */}
        <section className="mb-6 rounded-xl border bg-white p-6 shadow-sm">
          <p className="text-sm text-gray-500">
            Total Purchase Invoices
          </p>

          <p className="mt-2 text-3xl font-bold text-green-700">
            {loading ? "..." : purchases.length}
          </p>
        </section>

        {/* Create Purchase */}
        <section className="mb-8 rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="mb-6 text-xl font-semibold">
            Create Purchase Invoice
          </h2>

          <form
            onSubmit={handleSubmit}
            className="space-y-6"
          >
            {/* Supplier and invoice information */}
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-2 block text-sm font-medium">
                  Supplier
                </label>

                <select
                  value={supplierId}
                  onChange={(e) =>
                    setSupplierId(e.target.value)
                  }
                  className="w-full rounded-lg border p-3"
                  required
                >
                  <option value="">
                    Select Supplier
                  </option>

                  {suppliers.map((supplier) => (
                    <option
                      key={supplier.id}
                      value={supplier.id}
                    >
                      {supplier.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Invoice Number
                </label>

                <input
                  value={invoiceNumber}
                  onChange={(e) =>
                    setInvoiceNumber(e.target.value)
                  }
                  placeholder="Enter invoice number"
                  className="w-full rounded-lg border p-3"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium">
                  Purchase Date
                </label>

                <input
                  type="date"
                  value={purchaseDate}
                  onChange={(e) =>
                    setPurchaseDate(e.target.value)
                  }
                  className="w-full rounded-lg border p-3"
                  required
                />
              </div>
            </div>

            {/* Purchase Items */}
            <div>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-semibold">
                  Purchase Items
                </h3>

                <button
                  type="button"
                  onClick={addItem}
                  className="rounded-lg bg-green-700 px-4 py-2 text-sm text-white hover:bg-green-800"
                >
                  + Add Item
                </button>
              </div>

              {items.map((item, index) => (
                <div
                  key={index}
                  className="mb-4 grid gap-3 rounded-lg border p-4 md:grid-cols-5"
                >
                  {/* Ingredient */}
                  <select
                    value={item.ingredientId}
                    onChange={(e) =>
                      updateItem(
                        index,
                        "ingredientId",
                        e.target.value
                      )
                    }
                    className="rounded-lg border p-3"
                    required
                  >
                    <option value="">
                      Ingredient
                    </option>

                    {ingredients.map((ingredient) => (
                      <option
                        key={ingredient.id}
                        value={ingredient.id}
                      >
                        {ingredient.name}
                      </option>
                    ))}
                  </select>

                  {/* Quantity */}
                  <input
                    type="number"
                    min="0.001"
                    step="0.001"
                    placeholder="Quantity"
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(
                        index,
                        "quantity",
                        e.target.value
                      )
                    }
                    className="rounded-lg border p-3"
                    required
                  />

                  {/* Unit */}
                  <input
                    value={item.unit}
                    onChange={(e) =>
                      updateItem(
                        index,
                        "unit",
                        e.target.value
                      )
                    }
                    placeholder="Unit"
                    className="rounded-lg border p-3"
                    required
                  />

                  {/* Unit Price */}
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="Unit Price"
                    value={item.unitPrice}
                    onChange={(e) =>
                      updateItem(
                        index,
                        "unitPrice",
                        e.target.value
                      )
                    }
                    className="rounded-lg border p-3"
                    required
                  />

                  {/* Item Total */}
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">
                      $
                      {(
                        (Number(item.quantity) || 0) *
                        (Number(item.unitPrice) || 0)
                      ).toFixed(2)}
                    </span>

                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItem(index)}
                        className="text-sm font-medium text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Notes */}
            <div>
              <label className="mb-2 block text-sm font-medium">
                Notes
              </label>

              <textarea
                value={notes}
                onChange={(e) =>
                  setNotes(e.target.value)
                }
                className="w-full rounded-lg border p-3"
                rows={3}
                placeholder="Optional notes..."
              />
            </div>

            {/* Total */}
            <div className="flex items-center justify-between rounded-lg bg-green-50 p-5">
              <span className="font-semibold">
                Invoice Total
              </span>

              <span className="text-2xl font-bold text-green-700">
                ${totalAmount.toFixed(2)}
              </span>
            </div>

            {/* Messages */}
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

            {/* Submit */}
            <button
              type="submit"
              disabled={
                saving ||
                loading ||
                !purchaseDate ||
                suppliers.length === 0 ||
                ingredients.length === 0
              }
              className="rounded-lg bg-green-700 px-6 py-3 font-semibold text-white hover:bg-green-800 disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : "Save Purchase Invoice"}
            </button>
          </form>
        </section>

        {/* Purchase History */}
        <section className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-semibold">
            Purchase History
          </h2>

          {loading ? (
            <p className="py-8 text-center text-gray-500">
              Loading purchases...
            </p>
          ) : purchases.length === 0 ? (
            <p className="py-8 text-center text-gray-500">
              No purchase invoices found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b text-sm text-gray-500">
                    <th className="p-3">Invoice</th>
                    <th className="p-3">Supplier</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Items</th>
                    <th className="p-3">Total</th>
                    <th className="p-3">Details</th>
                  </tr>
                </thead>

                <tbody>
                  {purchases.map((purchase) => (
                    <tr
                      key={purchase.id}
                      className="border-b hover:bg-gray-50"
                    >
                      <td className="p-3 font-medium">
                        {purchase.invoiceNumber || "N/A"}
                      </td>

                      <td className="p-3">
                        {purchase.supplier.name}
                      </td>

                      <td className="p-3">
                        {new Date(
                          purchase.purchaseDate
                        ).toLocaleDateString("en-GB")}
                      </td>

                      <td className="p-3">
                        {purchase.items.length}
                      </td>

                      <td className="p-3 font-semibold text-green-700">
                        $
                        {Number(
                          purchase.totalAmount
                        ).toFixed(2)}
                      </td>

                      <td className="p-3">
                        <Link
                          href={`/purchases/${purchase.id}`}
                          className="font-medium text-blue-700 hover:underline"
                        >
                          View Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
