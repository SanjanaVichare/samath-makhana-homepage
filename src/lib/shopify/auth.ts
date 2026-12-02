import SHOPIFY_CONFIG, { getMissingCustomerAuthConfig, isCustomerAuthConfigured } from "./config";
import { getAuthDiscovery } from "./discovery";

const RETURN_TO_KEY = "shopify_return_to";
const STATE_KEY = "shopify_state";
const CODE_VERIFIER_KEY = "shopify_code_verifier";

function generateRandomString(length = 64) {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return Array.from(array)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, length);
}

async function generateCodeChallenge(verifier: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return btoa(String.fromCharCode(...new Uint8Array(digest)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=/g, "");
}

/** Only allow same-site relative paths, to avoid open redirects. */
export function sanitizeReturnTo(value?: string | null) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return null;
  return value;
}

export function consumeReturnTo() {
  const value = sessionStorage.getItem(RETURN_TO_KEY);
  sessionStorage.removeItem(RETURN_TO_KEY);
  return sanitizeReturnTo(value) ?? "/account";
}

export function getRedirectUri() {
  return SHOPIFY_CONFIG.redirectUri || `${window.location.origin}/auth/callback`;
}

/**
 * Sends the shopper to Shopify's hosted sign-in page. New customer accounts
 * use a one-time email code (and Google / Shop sign-in if enabled), so the
 * same page handles both "log in" and "create account".
 */
export async function login(returnTo?: string | null) {
  if (!isCustomerAuthConfigured()) {
    throw new Error(
      `Shopify customer accounts are not configured. Missing: ${getMissingCustomerAuthConfig().join(", ")}`,
    );
  }

  const discovery = await getAuthDiscovery();

  const state = generateRandomString(32);
  const codeVerifier = generateRandomString(64);
  const codeChallenge = await generateCodeChallenge(codeVerifier);

  sessionStorage.setItem(STATE_KEY, state);
  sessionStorage.setItem(CODE_VERIFIER_KEY, codeVerifier);

  const safeReturn = sanitizeReturnTo(returnTo);
  if (safeReturn) sessionStorage.setItem(RETURN_TO_KEY, safeReturn);
  else sessionStorage.removeItem(RETURN_TO_KEY);

  const url = new URL(discovery.authorization_endpoint);
  url.searchParams.set("scope", "openid email customer-account-api:full");
  url.searchParams.set("client_id", SHOPIFY_CONFIG.customerClientId!);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("redirect_uri", getRedirectUri());
  url.searchParams.set("state", state);
  url.searchParams.set("code_challenge", codeChallenge);
  url.searchParams.set("code_challenge_method", "S256");

  window.location.href = url.toString();
}

export const signup = login;

export function getStoredOAuthState() {
  return sessionStorage.getItem(STATE_KEY);
}

export function getStoredCodeVerifier() {
  return sessionStorage.getItem(CODE_VERIFIER_KEY);
}

export function clearOAuthState() {
  sessionStorage.removeItem(STATE_KEY);
  sessionStorage.removeItem(CODE_VERIFIER_KEY);
}

/** Exchanges the ?code= from Shopify for access/refresh/id tokens. */
export async function exchangeCodeForTokens(code: string) {
  const codeVerifier = getStoredCodeVerifier();
  if (!codeVerifier) throw new Error("Missing PKCE code verifier — please start the login again.");

  const discovery = await getAuthDiscovery();

  const res = await fetch(discovery.token_endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "authorization_code",
      client_id: SHOPIFY_CONFIG.customerClientId!,
      redirect_uri: getRedirectUri(),
      code,
      code_verifier: codeVerifier,
    }).toString(),
  });

  const data = await res.json().catch(() => null);

  if (!res.ok || !data?.access_token) {
    throw new Error(data?.error_description || data?.error || `Token exchange failed (${res.status})`);
  }

  return data as {
    access_token: string;
    id_token?: string;
    refresh_token?: string;
    expires_in?: number;
  };
}
