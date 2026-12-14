
export const instant = false;

import prisma from "@/lib/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function PurchaseDetailsPage({
  params,
}: Props) {
  const { id } = await params;

  const purchase = await prisma.purchase.findUnique({
    where: { id },
    include: {
      supplier: true,
      items: {
        include: {
          ingredient: true,
        },
      },
    },
  });

  if (!purchase) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-gray-50 p-6 md:p-8 text-gray-900">
      <div className="mx-auto max-w-5xl">

        <Link
          href="/purchases"
          className="mb-6 inline-block text-sm font-medium text-green-700 hover:underline"
        >
          ← Back to Purchases
        </Link>

        <div className="rounded-xl border bg-white p-6 shadow-sm md:p-8">

          <div className="mb-8 border-b pb-5">
            <p className="text-sm font-medium text-green-700">
              Mise / Management
            </p>

            <h1 className="mt-2 text-3xl font-bold">
              Purchase Invoice
            </h1>

            <p className="mt-2 text-gray-500">
              Invoice details and purchased ingredients.
            </p>
          </div>

          <div className="mb-8 grid gap-6 md:grid-cols-2">

            <div>
              <p className="text-sm text-gray-500">Supplier</p>
              <p className="mt-1 font-semibold">
                {purchase.supplier.name}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">
                Invoice Number
              </p>
              <p className="mt-1 font-semibold">
                {purchase.invoiceNumber || "N/A"}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">
                Purchase Date
              </p>
              <p className="mt-1 font-semibold">
                {purchase.purchaseDate.toLocaleDateString("en-GB")}
              </p>
            </div>

            <div>
              <p className="text-sm text-gray-500">
                Total Amount
              </p>
              <p className="mt-1 text-2xl font-bold text-green-700">
                ${Number(purchase.totalAmount).toFixed(2)}
              </p>
            </div>

          </div>

          <h2 className="mb-4 text-xl font-bold">
            Purchase Items
          </h2>

          {purchase.items.length === 0 ? (
            <p className="rounded-lg bg-gray-50 p-5 text-gray-500">
              No purchase items found.
            </p>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-left text-sm">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="p-3">Ingredient</th>
                    <th className="p-3">Quantity</th>
                    <th className="p-3">Unit</th>
                    <th className="p-3">Unit Price</th>
                    <th className="p-3">Total</th>
                  </tr>
                </thead>

                <tbody>
                  {purchase.items.map((item) => (
                    <tr key={item.id} className="border-t">
                      <td className="p-3 font-medium">
                        {item.ingredient.name}
                      </td>

                      <td className="p-3">
                        {Number(item.quantity)}
                      </td>

                      <td className="p-3">{item.unit}</td>

                      <td className="p-3">
                        ${Number(item.unitPrice).toFixed(2)}
                      </td>

                      <td className="p-3 font-semibold">
                        ${Number(item.totalPrice).toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {purchase.notes && (
            <div className="mt-8 rounded-lg bg-gray-50 p-5">
              <h3 className="font-bold">Notes</h3>
              <p className="mt-2 whitespace-pre-wrap text-gray-600">
                {purchase.notes}
              </p>
            </div>
          )}

        </div>
      </div>
    </main>
  );
}
