import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { signup } from "@/lib/shopify/auth";

export const Route = createFileRoute("/signup")({
  validateSearch: (search: { redirect?: unknown }): { redirect?: string } => ({
    redirect: typeof search.redirect === "string" ? search.redirect : undefined,
  }),
  component: SignupPage,
});

function SignupPage() {
  const { redirect } = Route.useSearch();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignup = async () => {
    setBusy(true);
    setError(null);
    try {
      await signup(redirect);
    } catch (error) {
      setBusy(false);
      console.error("Signup error:", error);

      setError("Unable to start signup. Please try again in a moment.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-100">
      <div className="bg-white shadow-xl rounded-xl p-10 w-full max-w-md">

        <h1 className="text-3xl font-bold text-center mb-3">
          Create Account
        </h1>

        <p className="text-center text-gray-500 mb-8">
          Create your Samarth Makhana account
        </p>

        <button
          type="button"
          onClick={handleSignup}
          disabled={busy}
          className="w-full bg-black text-white rounded-lg p-3 hover:bg-neutral-800 transition disabled:opacity-60"
        >
          Create Account
        </button>

        {error && <p className="mt-3 text-center text-sm text-red-600">{error}</p>}

        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-300" />
          </div>

          <div className="relative flex justify-center text-sm">
            <span className="px-4 bg-white text-gray-500">
              You'll continue securely with Shopify
            </span>
          </div>
        </div>

        <p className="text-center text-sm text-gray-600">
          Already have an account?{" "}
          <Link
            to="/login"
            search={{ redirect }}
            className="font-semibold text-black underline"
          >
            Login
          </Link>
        </p>

      </div>
    </div>
  );
}