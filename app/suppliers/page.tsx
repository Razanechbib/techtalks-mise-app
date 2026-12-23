
"use client";

import { useEffect, useState } from "react";

type Supplier = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [name, setName] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function fetchSuppliers() {
    try {
      const response = await fetch("/api/suppliers");

      if (!response.ok) {
        throw new Error("Failed to load suppliers.");
      }

      const data = await response.json();
      setSuppliers(Array.isArray(data) ? data : []);
    } catch {
      setError("Could not load suppliers. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchSuppliers();
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (!name.trim()) {
      setError("Please enter a supplier name.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const url = editingId
        ? `/api/suppliers/${editingId}`
        : "/api/suppliers";

      const response = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name: name.trim() }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to save supplier.");
      }

      setName("");
      setEditingId(null);
      setSuccess("Supplier saved successfully!");

      await fetchSuppliers();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save supplier."
      );
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(supplier: Supplier) {
    setName(supplier.name);
    setEditingId(supplier.id);
    setError("");
    setSuccess("");
  }

  function handleCancel() {
    setEditingId(null);
    setName("");
    setError("");
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Are you sure you want to delete this supplier?")) {
      return;
    }

    try {
      setError("");
      setSuccess("");

      const response = await fetch(`/api/suppliers/${id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        throw new Error("Failed to delete supplier.");
      }

      setSuccess("Supplier deleted successfully!");
      await fetchSuppliers();
    } catch {
      setError("Could not delete supplier. Please try again.");
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 p-6 md:p-10">
      <div className="mx-auto max-w-5xl">
        <div className="mb-8">
          <p className="text-sm font-medium text-emerald-700">
            MISE MANAGEMENT
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            Supplier Management
          </h1>

          <p className="mt-2 text-gray-500">
            Manage your suppliers in one place.
          </p>
        </div>

        <div className="mb-8 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-gray-900">
            {editingId ? "Edit Supplier" : "Add New Supplier"}
          </h2>

          <form
            onSubmit={handleSubmit}
            className="flex flex-col gap-3 sm:flex-row"
          >
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter supplier name"
              className="flex-1 rounded-lg border border-gray-300 px-4 py-3 text-gray-900"
              required
            />

            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-emerald-700 px-6 py-3 font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Supplier"
                  : "Add Supplier"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={handleCancel}
                className="rounded-lg border border-gray-300 px-5 py-3 text-gray-700"
              >
                Cancel
              </button>
            )}
          </form>

          {error && (
            <p className="mt-3 text-sm text-red-600">{error}</p>
          )}

          {success && (
            <p className="mt-3 text-sm text-green-700">{success}</p>
          )}
        </div>

        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-6 py-5">
            <h2 className="text-lg font-semibold text-gray-900">
              Suppliers
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              {suppliers.length} supplier(s) found
            </p>
          </div>

          {loading ? (
            <p className="p-6 text-gray-500">Loading suppliers...</p>
          ) : suppliers.length === 0 ? (
            <p className="p-8 text-center text-gray-500">
              No suppliers yet. Add your first supplier above.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-gray-50 text-sm text-gray-600">
                  <tr>
                    <th className="px-6 py-4 font-medium">
                      Supplier Name
                    </th>
                    <th className="px-6 py-4 font-medium">
                      Created At
                    </th>
                    <th className="px-6 py-4 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {suppliers.map((supplier) => (
                    <tr key={supplier.id}>
                      <td className="px-6 py-4 font-medium text-gray-900">
                        {supplier.name}
                      </td>

                      <td className="px-6 py-4 text-sm text-gray-500">
                        {new Date(supplier.createdAt).toLocaleDateString()}
                      </td>

                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => handleEdit(supplier)}
                          className="mr-4 text-sm font-medium text-emerald-700"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDelete(supplier.id)}
                          className="text-sm font-medium text-red-600"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
