import Link from "next/link";

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-lg text-gray-900">
        <h1 className="mb-2 text-center text-3xl font-bold">
          Mise
        </h1>

        <p className="mb-6 text-center text-gray-500">
          Sign in to your account
        </p>

        <form className="space-y-4">
          <div>
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className="mt-1 w-full rounded-lg border p-3"
              placeholder="Enter your email"
            />
          </div>

          <div>
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className="mt-1 w-full rounded-lg border p-3"
              placeholder="Enter your password"
            />
          </div>

          <button
            type="button"
            disabled
            className="w-full rounded-lg bg-green-700 p-3 text-white disabled:opacity-60"
          >
            Sign In
          </button>
        </form>

        <p className="mt-6 text-center text-sm">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="text-green-700">
            Register
          </Link>
        </p>
      </div>
    </main>
  );
}
