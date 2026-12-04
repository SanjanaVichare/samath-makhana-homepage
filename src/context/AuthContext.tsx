import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";

import { getCustomer, NotAuthenticatedError } from "@/lib/shopify/customer";
import { logout as shopifyLogout } from "@/lib/shopify/logout";
import { AUTH_EVENT, hasSession } from "@/lib/shopify/session";
import type { ShopifyCustomer } from "@/lib/shopify/types";

type AuthStatus = "loading" | "authenticated" | "unauthenticated";

type AuthCtx = {
  status: AuthStatus;
  customer: ShopifyCustomer | null;
  refresh: () => Promise<void>;
  logout: () => Promise<void>;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [customer, setCustomer] = useState<ShopifyCustomer | null>(null);

  const refresh = useCallback(async () => {
    if (!hasSession()) {
      setCustomer(null);
      setStatus("unauthenticated");
      return;
    }
    try {
      const c = await getCustomer();
      setCustomer(c);
      setStatus(c ? "authenticated" : "unauthenticated");
    } catch (err) {
      if (!(err instanceof NotAuthenticatedError)) console.error("Could not load customer:", err);
      setCustomer(null);
      setStatus(hasSession() ? "authenticated" : "unauthenticated");
    }
  }, []);

  useEffect(() => {
    refresh();
    const onChange = () => refresh();
    window.addEventListener(AUTH_EVENT, onChange);
    // keep tabs in sync when logging in/out in another tab
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener(AUTH_EVENT, onChange);
      window.removeEventListener("storage", onChange);
    };
  }, [refresh]);

  return (
    <Ctx.Provider value={{ status, customer, refresh, logout: shopifyLogout }}>{children}</Ctx.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
