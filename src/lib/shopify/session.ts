// Customer login session (Shopify Customer Account API, public PKCE client).
//
// Security notes:
// - Tokens live in sessionStorage: scoped to this tab, cleared when it closes.
// - The long-lived REFRESH token is deliberately NOT stored in the browser.
//   If a script injection (XSS) ever happened, an attacker could only steal a
//   short-lived access token, not a token that keeps the account open for weeks.
//   When the access token expires the customer is signed out and clicks
//   "Login" again (Shopify usually remembers them, so it's one click).
// - The fully server-side version (tokens in HttpOnly cookies) is described in
//   SECURITY.md under "Next step: server-side sessions".

export const AUTH_EVENT = "samarth:auth-changed";

const ACCESS_TOKEN = "shopify_access_token";
const ID_TOKEN = "shopify_id_token";
const EXPIRES_AT = "shopify_token_expires_at";
// Older versions of the site stored this; it's removed whenever we touch the session.
const LEGACY_REFRESH_TOKEN = "shopify_refresh_token";

export type TokenPayload = {
  access_token: string;
  id_token?: string;
  refresh_token?: string;
  expires_in?: number;
};

const isBrowser = () => typeof window !== "undefined";

export function saveSession(token: TokenPayload) {
  sessionStorage.setItem(ACCESS_TOKEN, token.access_token);

  if (token.id_token) {
    sessionStorage.setItem(ID_TOKEN, token.id_token);
  }

  // Default to 1 hour if Shopify doesn't say, so a token never lives forever.
  const expiresIn = token.expires_in && token.expires_in > 0 ? token.expires_in : 3600;
  sessionStorage.setItem(EXPIRES_AT, String(Date.now() + expiresIn * 1000));

  sessionStorage.removeItem(LEGACY_REFRESH_TOKEN);

  emitAuthChange();
}

export function getTokenExpiresAt() {
  if (!isBrowser()) return null;
  const value = sessionStorage.getItem(EXPIRES_AT);
  return value ? Number(value) : null;
}

export function isTokenExpired(bufferSeconds = 30) {
  const expiresAt = getTokenExpiresAt();
  // No expiry recorded → treat as expired rather than valid forever.
  if (!expiresAt || !Number.isFinite(expiresAt)) return true;
  return expiresAt <= Date.now() + bufferSeconds * 1000;
}

/** Returns the access token if it's still valid; otherwise signs the customer out locally. */
export function getAccessToken() {
  if (!isBrowser()) return null;

  sessionStorage.removeItem(LEGACY_REFRESH_TOKEN);

  const token = sessionStorage.getItem(ACCESS_TOKEN);
  if (!token) return null;

  if (isTokenExpired()) {
    clearSession();
    return null;
  }

  return token;
}

/** Kept for compatibility with older imports. */
export async function getValidAccessToken() {
  return getAccessToken();
}

export function getIdToken() {
  if (!isBrowser()) return null;
  return sessionStorage.getItem(ID_TOKEN);
}

export function clearSession() {
  if (!isBrowser()) return;

  [
    ACCESS_TOKEN,
    ID_TOKEN,
    EXPIRES_AT,
    LEGACY_REFRESH_TOKEN,
    "shopify_state",
    "shopify_code_verifier",
    "shopify_return_to",
  ].forEach((key) => sessionStorage.removeItem(key));

  emitAuthChange();
}

export function emitAuthChange() {
  if (isBrowser()) {
    window.dispatchEvent(new Event(AUTH_EVENT));
  }
}
