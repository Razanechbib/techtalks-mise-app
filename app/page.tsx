
import { Suspense } from "react";
import Link from "next/link";
import prisma from "../lib/prisma";

const modules = [
  {
    number: "01",
    title: "Ingredients",
    description: "Manage ingredients, units and purchase prices.",
    href: "/ingredients",
    icon: "🥬",
    color: "bg-emerald-50 text-emerald-700",
  },
  {
    number: "02",
    title: "Suppliers",
    description: "Manage restaurant suppliers and their products.",
    href: "/suppliers",
    icon: "🚚",
    color: "bg-blue-50 text-blue-700",
  },
  {
    number: "03",
    title: "Purchases",
    description: "Record invoices and track ingredient price changes.",
    href: "/purchases",
    icon: "🧾",
    color: "bg-orange-50 text-orange-700",
  },
  {
    number: "04",
    title: "Recipes",
    description: "Create recipes, sub-recipes and calculate food costs.",
    href: "/recipes",
    icon: "👨‍🍳",
    color: "bg-purple-50 text-purple-700",
  },
];

function formatAmount(value: number) {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

async function DashboardContent() {
  const [
    ingredientsCount,
    suppliersCount,
    purchasesCount,
    recipesCount,
    purchaseTotal,
    recentPurchases,
  ] = await Promise.all([
    prisma.ingredient.count(),
    prisma.supplier.count(),
    prisma.purchase.count(),
    prisma.recipe.count(),

    prisma.purchase.aggregate({
      _sum: {
        totalAmount: true,
      },
    }),

    prisma.purchase.findMany({
      take: 5,
      orderBy: {
        purchaseDate: "desc",
      },
      include: {
        supplier: {
          select: {
            name: true,
          },
        },
      },
    }),
  ]);

  const totalPurchaseAmount = Number(
    purchaseTotal._sum.totalAmount ?? 0
  );

  const statistics = [
    {
      title: "Total Ingredients",
      value: ingredientsCount,
      icon: "🥬",
      color: "bg-emerald-50 text-emerald-700",
      href: "/ingredients",
    },
    {
      title: "Total Suppliers",
      value: suppliersCount,
      icon: "🚚",
      color: "bg-blue-50 text-blue-700",
      href: "/suppliers",
    },
    {
      title: "Total Purchases",
      value: purchasesCount,
      icon: "🧾",
      color: "bg-orange-50 text-orange-700",
      href: "/purchases",
    },
    {
      title: "Total Recipes",
      value: recipesCount,
      icon: "👨‍🍳",
      color: "bg-purple-50 text-purple-700",
      href: "/recipes",
    },
  ];

  return (
    <main className="min-h-screen bg-slate-50 text-gray-900">

      {/* Header */}
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5">

          <Link href="/" className="text-2xl font-bold text-green-700">
            Mise<span className="text-gray-400">.</span>
          </Link>

          <nav className="flex flex-wrap gap-5 text-sm font-medium">
            <Link href="/" className="text-green-700">Dashboard</Link>
            <Link href="/ingredients" className="hover:text-green-700">Ingredients</Link>
            <Link href="/suppliers" className="hover:text-green-700">Suppliers</Link>
            <Link href="/purchases" className="hover:text-green-700">Purchases</Link>
            <Link href="/recipes" className="hover:text-green-700">Recipes</Link>
          </nav>

        </div>
      </header>

      <div className="mx-auto max-w-7xl px-6 py-10">

        {/* Welcome Section */}
        <section className="rounded-2xl bg-gradient-to-r from-green-800 to-emerald-600 p-8 text-white shadow-lg md:p-12">

          <p className="mb-3 text-sm font-medium text-green-100">
            RESTAURANT MANAGEMENT SYSTEM
          </p>

          <h1 className="text-4xl font-bold md:text-5xl">
            Welcome to Mise
          </h1>

          <p className="mt-4 max-w-2xl text-green-50">
            Manage your ingredients, suppliers, purchases and recipes
            in one place. Monitor food costs and make smarter
            restaurant management decisions.
          </p>

          <Link
            href="/recipes"
            className="mt-7 inline-block rounded-lg bg-white px-6 py-3 font-semibold text-green-800 hover:bg-green-50"
          >
            Manage Recipes →
          </Link>

        </section>

        {/* Dashboard Statistics */}
        <section className="mt-10">

          <div className="mb-6">
            <h2 className="text-2xl font-bold">
              Dashboard Overview
            </h2>

            <p className="mt-2 text-gray-500">
              Live statistics from your restaurant database.
            </p>
          </div>

          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">

            {statistics.map((stat) => (
              <Link
                key={stat.title}
                href={stat.href}
                className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >

                <div className="flex items-center justify-between">

                  <span className={`rounded-xl p-3 text-2xl ${stat.color}`}>
                    {stat.icon}
                  </span>

                  <span className="text-sm text-gray-400">
                    Live
                  </span>

                </div>

                <p className="mt-5 text-sm font-medium text-gray-500">
                  {stat.title}
                </p>

                <p className="mt-1 text-3xl font-bold text-gray-900">
                  {stat.value.toLocaleString("en-US")}
                </p>

              </Link>
            ))}

          </div>
        </section>

        {/* Purchase Summary */}
        <section className="mt-6 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">

          <div className="flex flex-wrap items-center justify-between gap-4">

            <div>
              <p className="text-sm font-medium text-gray-500">
                Total Purchase Value
              </p>

              <h2 className="mt-2 text-3xl font-bold text-gray-900">
                {formatAmount(totalPurchaseAmount)}
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Total value of all recorded purchases.
              </p>
            </div>

            <Link
              href="/purchases"
              className="rounded-lg bg-green-50 px-5 py-3 text-sm font-semibold text-green-700 hover:bg-green-100"
            >
              View Purchases →
            </Link>

          </div>
        </section>

        {/* Recent Purchases */}
        <section className="mt-10 rounded-xl border border-gray-200 bg-white p-6 shadow-sm">

          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">

            <div>
              <h2 className="text-xl font-bold">
                Recent Purchases
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Your latest recorded purchase invoices.
              </p>
            </div>

            <Link
              href="/purchases"
              className="text-sm font-semibold text-green-700 hover:text-green-800"
            >
              View All →
            </Link>

          </div>

          {recentPurchases.length === 0 ? (

            <div className="rounded-lg bg-gray-50 p-8 text-center">

              <p className="text-gray-500">
                No purchases recorded yet.
              </p>

              <Link
                href="/purchases"
                className="mt-3 inline-block text-sm font-semibold text-green-700 hover:underline"
              >
                Record your first purchase →
              </Link>

            </div>

          ) : (

            <div className="overflow-x-auto">

              <table className="w-full text-left text-sm">

                <thead>
                  <tr className="border-b text-gray-500">
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Supplier</th>
                    <th className="px-4 py-3 font-medium">Invoice</th>
                    <th className="px-4 py-3 text-right font-medium">Total</th>
                  </tr>
                </thead>

                <tbody>

                  {recentPurchases.map((purchase) => (
                    <tr
                      key={purchase.id}
                      className="border-b last:border-0 hover:bg-gray-50"
                    >

                      <td className="px-4 py-4 text-gray-600">
                        {purchase.purchaseDate.toLocaleDateString("en-GB")}
                      </td>

                      <td className="px-4 py-4 font-medium text-gray-900">
                        {purchase.supplier.name}
                      </td>

                      <td className="px-4 py-4 text-gray-600">
                        {purchase.invoiceNumber || "—"}
                      </td>

                      <td className="px-4 py-4 text-right font-semibold text-gray-900">
                        {formatAmount(Number(purchase.totalAmount))}
                      </td>

                    </tr>
                  ))}

                </tbody>

              </table>

            </div>

          )}

        </section>

        {/* Management Modules */}
        <section className="mt-10">

          <div className="mb-6">
            <h2 className="text-2xl font-bold">
              Management Modules
            </h2>

            <p className="mt-2 text-gray-500">
              Select a section to manage your restaurant.
            </p>
          </div>

          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">

            {modules.map((module) => (
              <Link
                key={module.number}
                href={module.href}
                className="group rounded-xl border border-gray-200 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:shadow-md"
              >

                <div className="flex items-center justify-between">

                  <span className={`rounded-xl p-3 text-2xl ${module.color}`}>
                    {module.icon}
                  </span>

                  <span className="text-sm text-gray-400">
                    {module.number}
                  </span>

                </div>

                <h3 className="mt-5 text-xl font-bold group-hover:text-green-700">
                  {module.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  {module.description}
                </p>

                <p className="mt-5 text-sm font-semibold text-green-700">
                  Open Module →
                </p>

              </Link>
            ))}

          </div>
        </section>

        {/* Core Workflow */}
        <section className="mt-10 rounded-xl border bg-white p-6 shadow-sm">

          <h2 className="text-xl font-bold">
            Mise Core Workflow
          </h2>

          <p className="mt-2 text-gray-500">
            Follow the main workflow to manage restaurant food costs.
          </p>

          <div className="mt-6 grid gap-4 md:grid-cols-5">

            {[
              "Manage Ingredients",
              "Create Recipes",
              "Record Purchases",
              "Recalculate Costs",
              "Monitor Food Costs",
            ].map((step, index) => (

              <div
                key={step}
                className="rounded-lg bg-green-50 p-4 text-center"
              >

                <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-full bg-green-700 font-bold text-white">
                  {index + 1}
                </div>

                <p className="mt-3 text-sm font-semibold text-gray-700">
                  {step}
                </p>

              </div>

            ))}

          </div>
        </section>

        <footer className="mt-12 border-t py-6 text-center text-sm text-gray-400">
          Mise Restaurant Management System © 2026
        </footer>

      </div>
    </main>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-50 p-10">
          <div className="mx-auto max-w-7xl rounded-xl bg-white p-8">
            Loading Mise Dashboard...
          </div>
        </main>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
