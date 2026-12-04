const env = import.meta.env;

/**
 * All values here are public (they ship to the browser by design):
 * - the Storefront public token only allows reading products and managing carts
 * - the Customer Account client is a "Public" PKCE client (no secret)
 *
 * OAuth / logout / Customer API URLs are NOT configured here — they are read
 * from the store's discovery endpoints (see discovery.ts), so switching stores
 * only needs the domain, token and client ID.
 */
const SHOPIFY_CONFIG = {
  storeDomain: (env.VITE_SHOPIFY_STORE_DOMAIN as string | undefined)
    ?.trim()
    .replace(/^https?:\/\//, "")
    .replace(/\/+$/, ""),

  apiVersion: ((env.VITE_SHOPIFY_STOREFRONT_API_VERSION as string | undefined) || "2026-07").trim(),

  storefrontToken: (env.VITE_SHOPIFY_STOREFRONT_PUBLIC_TOKEN as string | undefined)?.trim(),

  customerClientId: (env.VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID as string | undefined)?.trim(),

  /** Optional override; defaults to `${window.location.origin}/auth/callback`. */
  redirectUri: (env.VITE_SHOPIFY_REDIRECT_URI as string | undefined)?.trim() || undefined,
};

export const isStorefrontConfigured = () =>
  Boolean(SHOPIFY_CONFIG.storeDomain && SHOPIFY_CONFIG.storefrontToken);

export const getMissingCustomerAuthConfig = () => {
  const missing: string[] = [];
  if (!SHOPIFY_CONFIG.storeDomain) missing.push("VITE_SHOPIFY_STORE_DOMAIN");
  if (!SHOPIFY_CONFIG.customerClientId) missing.push("VITE_SHOPIFY_CUSTOMER_ACCOUNT_CLIENT_ID");
  return missing;
};

export const isCustomerAuthConfigured = () => getMissingCustomerAuthConfig().length === 0;

export default SHOPIFY_CONFIG;
