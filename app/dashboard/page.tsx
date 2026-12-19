import { auth, signOut } from "@/auth";
import { redirect } from "next/navigation";
import { Suspense } from "react";

async function DashboardContent() {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold">
        Mise Dashboard
      </h1>

      <p>Welcome, {session.user.name}</p>

      <form
        action={async () => {
          "use server";
          await signOut({ redirectTo: "/login" });
        }}
      >
        <button
          type="submit"
          className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-white"
        >
          Logout
        </button>
      </form>
    </main>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<p className="p-8">Loading...</p>}>
      <DashboardContent />
    </Suspense>
  );
}
