import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { Suspense, type ReactNode } from "react";

async function ProtectedRecipes({
  children,
}: {
  children: ReactNode;
}) {
  const session = await auth();

  if (!session?.user) {
    redirect("/login");
  }

  return <>{children}</>;
}

export default function RecipesLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<p>Loading...</p>}>
      <ProtectedRecipes>
        {children}
      </ProtectedRecipes>
    </Suspense>
  );
}