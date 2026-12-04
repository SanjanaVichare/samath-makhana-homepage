import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import {
  clearOAuthState,
  consumeReturnTo,
  exchangeCodeForTokens,
  getStoredOAuthState,
} from "@/lib/shopify/auth";
import { saveSession } from "@/lib/shopify/session";

export const Route = createFileRoute("/auth/callback")({
  component: AuthCallbackPage,
});

function AuthCallbackPage() {
  const hasRun = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;

    (async () => {
      const params = new URLSearchParams(window.location.search);
      const code = params.get("code");
      const state = params.get("state");
      const shopifyError = params.get("error");

      try {
        if (shopifyError) {
          throw new Error(params.get("error_description") || shopifyError);
        }
        if (!code) throw new Error("Shopify did not return a login code.");

        const savedState = getStoredOAuthState();
        if (!state || !savedState || state !== savedState) {
          throw new Error("Your login link expired or was opened in a different tab. Please try again.");
        }

        const tokens = await exchangeCodeForTokens(code);
        saveSession(tokens);
        clearOAuthState();

        window.location.replace(consumeReturnTo());
      } catch (err) {
        console.error("Shopify login callback failed:", err);
        clearOAuthState();
        setError(err instanceof Error ? err.message : "Login failed. Please try again.");
      }
    })();
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-100 px-4">
      <div className="bg-white rounded-2xl shadow-xl p-10 text-center max-w-md w-full">
        {error ? (
          <>
            <h1 className="text-2xl font-semibold">We couldn't sign you in</h1>
            <p className="text-gray-500 mt-2 text-sm">{error}</p>
            <Link
              to="/login"
              className="mt-6 inline-block w-full bg-black text-white rounded-lg p-3 hover:bg-neutral-800 transition"
            >
              Try again
            </Link>
          </>
        ) : (
          <>
            <div className="mx-auto mb-5 w-10 h-10 border-4 border-gray-200 border-t-black rounded-full animate-spin" />
            <h1 className="text-2xl font-semibold">Signing you in...</h1>
            <p className="text-gray-500 mt-2">Please wait while we finish setting up your account.</p>
          </>
        )}
      </div>
    </div>
  );
}
