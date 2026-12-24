



"use client";

import { useEffect, useState } from "react";

type Supplier = {
  id: string;
  name: string;
};

type Ingredient = {
  id: string;
  name: string;
  unit: string;
};

type PurchaseItem = {
  ingredientId: string;
  quantity: string;
  unitPrice: string;
};

export default function PurchasesPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [supplierId, setSupplierId] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<PurchaseItem[]>([
    { ingredientId: "", quantity: "", unitPrice: "" },
  ]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    async function loadData() {
      try {
        const [supplierRes, ingredientRes] = await Promise.all([
          fetch("/api/suppliers"),
          fetch("/api/ingredients"),
        ]);

        if (!supplierRes.ok || !ingredientRes.ok) {
          throw new Error("Failed to load suppliers or ingredients.");
        }

        const supplierData = await supplierRes.json();
        const ingredientData = await ingredientRes.json();

        setSuppliers(
          Array.isArray(supplierData)
            ? supplierData
            : supplierData.suppliers ?? []
        );

        setIngredients(
          Array.isArray(ingredientData)
            ? ingredientData
            : ingredientData.ingredients ?? []
        );
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load data."
        );
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  function updateItem(
    index: number,
    field: keyof PurchaseItem,
    value: string
  ) {
    setItems((current) =>
      current.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  }

  function addItem() {
    setItems((current) => [
      ...current,
      { ingredientId: "", quantity: "", unitPrice: "" },
    ]);
  }

  function removeItem(index: number) {
    setItems((current) => current.filter((_, i) => i !== index));
  }

  const total = items.reduce(
    (sum, item) =>
      sum +
      (Number(item.quantity) || 0) *
        (Number(item.unitPrice) || 0),
    0
  );

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!supplierId) {
      setError("Please select a supplier.");
      return;
    }

    if (
      items.length === 0 ||
      items.some(
        (item) =>
          !item.ingredientId ||
          item.quantity === "" ||
          item.unitPrice === "" ||
          Number(item.quantity) <= 0 ||
          Number(item.unitPrice) < 0
      )
    ) {
      setError("Please complete all purchase item fields correctly.");
      return;
    }

    try {
      setSaving(true);

      const response = await fetch("/api/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supplierId,
          invoiceNumber,
          notes,
          items: items.map((item) => ({
            ingredientId: item.ingredientId,
            quantity: Number(item.quantity),
            unitPrice: Number(item.unitPrice),
          })),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to save purchase.");
      }

      setSuccess("Purchase saved successfully!");
      setSupplierId("");
      setInvoiceNumber("");
      setNotes("");
      setItems([{ ingredientId: "", quantity: "", unitPrice: "" }]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="p-8">Loading purchase form...</div>;
  }

  return (
    <div className="mx-auto max-w-4xl p-8">
      <h1 className="mb-6 text-3xl font-bold">New Purchase</h1>

      <p className="mb-4 text-sm text-gray-600">
        Selected supplier ID: {supplierId || "Nothing selected"}
      </p>

      <p className="mb-4 text-sm text-gray-500">
        {suppliers.length} suppliers loaded · {ingredients.length} ingredients
        loaded
      </p>

      {error && (
        <p className="mb-4 rounded bg-red-100 p-3 text-red-700">
          {error}
        </p>
      )}

      {success && (
        <p className="mb-4 rounded bg-green-100 p-3 text-green-700">
          {success}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="mb-2 block font-medium">Supplier</label>

          <select
            defaultValue=""
            onChange={(event) => {
              const selectedId = event.currentTarget.value;
              alert("Selected value: " + selectedId);
              setSupplierId(selectedId);
            }}
            className="w-full rounded border p-3"
            required
          >
            <option value="">Select supplier</option>
            {suppliers.map((supplier) => (
              <option key={supplier.id} value={supplier.id}>
                {supplier.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-2 block font-medium">Invoice Number</label>
          <input
            type="text"
            value={invoiceNumber}
            onChange={(event) => setInvoiceNumber(event.target.value)}
            className="w-full rounded border p-3"
            placeholder="Enter invoice number"
          />
        </div>

        <div>
          <label className="mb-2 block font-medium">Purchase Items</label>

          {items.map((item, index) => (
            <div
              key={index}
              className="mb-4 grid grid-cols-1 gap-3 rounded border p-4 md:grid-cols-4"
            >
              <select
                value={item.ingredientId}
                onChange={(event) =>
                  updateItem(index, "ingredientId", event.currentTarget.value)
                }
                className="rounded border p-3"
                required
              >
                <option value="">Select ingredient</option>
                {ingredients.map((ingredient) => (
                  <option key={ingredient.id} value={ingredient.id}>
                    {ingredient.name} ({ingredient.unit})
                  </option>
                ))}
              </select>

              <input
                type="number"
                min="0.001"
                step="0.001"
                placeholder="Quantity"
                value={item.quantity}
                onChange={(event) =>
                  updateItem(index, "quantity", event.target.value)
                }
                className="rounded border p-3"
                required
              />

              <input
                type="number"
                min="0"
                step="0.01"
                placeholder="Price per unit"
                value={item.unitPrice}
                onChange={(event) =>
                  updateItem(index, "unitPrice", event.target.value)
                }
                className="rounded border p-3"
                required
              />

              <button
                type="button"
                onClick={() => removeItem(index)}
                disabled={items.length === 1}
                className="rounded bg-red-100 px-3 py-2 text-red-700 disabled:opacity-50"
              >
                Remove
              </button>
            </div>
          ))}

          <button
            type="button"
            onClick={addItem}
            className="rounded bg-gray-200 px-4 py-2"
          >
            + Add Item
          </button>
        </div>

        <div>
          <label className="mb-2 block font-medium">Notes</label>
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            className="w-full rounded border p-3"
            rows={3}
            placeholder="Optional notes"
          />
        </div>

        <p className="text-xl font-bold">Total: ${total.toFixed(2)}</p>

        <button
          type="submit"
          disabled={saving}
          className="rounded bg-blue-600 px-6 py-3 text-white disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Purchase"}
        </button>
      </form>
    </div>
  );
}
