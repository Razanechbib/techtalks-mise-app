import Link from "next/link";

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-100 p-4">
      <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-lg text-gray-900">
        <h1 className="mb-2 text-center text-3xl font-bold">
          Mise
        </h1>

        <p className="mb-6 text-center text-gray-500">
          Create your account
        </p>

        <form className="space-y-4">
          <div>
            <label htmlFor="name">Full Name</label>
            <input
              id="name"
              name="name"
              type="text"
              autoComplete="name"
              required
              className="mt-1 w-full rounded-lg border p-3"
              placeholder="Enter your full name"
            />
          </div>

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
              autoComplete="new-password"
              required
              minLength={8}
              className="mt-1 w-full rounded-lg border p-3"
              placeholder="Create a password"
            />
          </div>

          <button
            type="button"
            disabled
            className="w-full rounded-lg bg-green-700 p-3 text-white disabled:opacity-60"
          >
            Create Account
          </button>
        </form>

        <p className="mt-6 text-center text-sm">
          Already have an account?{" "}
          <Link href="/login" className="text-green-700">
            Sign In
          </Link>
        </p>
      </div>
    </main>
  );
}
