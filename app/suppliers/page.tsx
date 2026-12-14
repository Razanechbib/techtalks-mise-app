
"use client";

import { useEffect, useMemo, useState } from "react";

type Supplier = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  _count?: {
    ingredients: number;
  };
};

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [name, setName] = useState("");
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;

    fetch("/api/suppliers")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "Failed to load suppliers.");
        }
        return data as Supplier[];
      })
      .then((data) => {
        if (active) setSuppliers(data);
      })
      .catch((err: Error) => {
        if (active) setError(err.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredSuppliers = useMemo(
    () =>
      suppliers.filter((supplier) =>
        supplier.name.toLowerCase().includes(search.trim().toLowerCase())
      ),
    [suppliers, search]
  );

  function resetForm() {
    setName("");
    setEditingId(null);
    setError("");
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const trimmedName = name.trim();

    if (!trimmedName) {
      setError("Supplier name is required.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        editingId ? `/api/suppliers/${editingId}` : "/api/suppliers",
        {
          method: editingId ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: trimmedName }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Operation failed.");
      }

      if (editingId) {
        setSuppliers((previous) =>
          previous.map((item) =>
            item.id === editingId
              ? { ...item, ...data }
              : item
          )
        );
        setSuccess("Supplier updated successfully.");
      } else {
        setSuppliers((previous) =>
          [...previous, data].sort((a, b) =>
            a.name.localeCompare(b.name)
          )
        );
        setSuccess("Supplier added successfully.");
      }

      resetForm();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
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
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Are you sure you want to delete this supplier?")) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      const response = await fetch(`/api/suppliers/${id}`, {
        method: "DELETE",
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to delete supplier.");
      }

      setSuppliers((previous) =>
        previous.filter((item) => item.id !== id)
      );

      if (editingId === id) resetForm();

      setSuccess("Supplier deleted successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    }
  }

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-10 text-gray-900">
      <div className="mx-auto max-w-5xl">

        <header className="mb-8">
          <p className="mb-2 text-sm font-medium text-green-700">
            Mise / Management
          </p>
          <h1 className="text-3xl font-bold">
            Suppliers
          </h1>
          <p className="mt-2 text-gray-600">
            Manage your suppliers and their relationships with ingredients.
          </p>
        </header>

        <section className="mb-6 rounded-xl border bg-white p-6 shadow-sm">
          <p className="text-sm text-gray-500">Total Suppliers</p>
          <p className="mt-2 text-3xl font-bold text-green-700">
            {loading ? "..." : suppliers.length}
          </p>
        </section>

        <section className="mb-8 rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-lg font-semibold">
            {editingId ? "Edit Supplier" : "Add New Supplier"}
          </h2>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium">
                Supplier Name
              </label>

              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter supplier name"
                className="w-full rounded-lg border border-gray-300 p-3 outline-none focus:border-green-600"
              />
            </div>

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

            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={saving || loading}
                className="rounded-lg bg-green-700 px-6 py-3 font-medium text-white hover:bg-green-800 disabled:opacity-50"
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
                  onClick={resetForm}
                  className="rounded-lg border px-6 py-3"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="rounded-xl border bg-white p-6 shadow-sm">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-lg font-semibold">
              Suppliers List
            </h2>

            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search suppliers..."
              className="rounded-lg border border-gray-300 p-2 outline-none focus:border-green-600"
            />
          </div>

          {loading ? (
            <p className="py-8 text-center text-gray-500">
              Loading suppliers...
            </p>
          ) : filteredSuppliers.length === 0 ? (
            <p className="py-8 text-center text-gray-500">
              No suppliers found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b text-sm text-gray-500">
                    <th className="py-3">Supplier Name</th>
                    <th className="py-3">Linked Ingredients</th>
                    <th className="py-3">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredSuppliers.map((supplier) => (
                    <tr key={supplier.id} className="border-b">
                      <td className="py-4 font-medium">
                        {supplier.name}
                      </td>

                      <td className="py-4">
                        {supplier._count?.ingredients ?? 0}
                      </td>

                      <td className="py-4">
                        <div className="flex gap-3">
                          <button
                            onClick={() => handleEdit(supplier)}
                            className="font-medium text-blue-700 hover:underline"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => handleDelete(supplier.id)}
                            className="font-medium text-red-700 hover:underline"
                          >
                            Delete
                          </button>
                        </div>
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
