import SHOPIFY_CONFIG from "./config";
import { getAuthDiscovery } from "./discovery";

export const AUTH_EVENT = "samarth:auth-changed";

// Tokens live in localStorage so shoppers stay signed in across tabs/visits.
const ACCESS_TOKEN = "shopify_access_token";
const ID_TOKEN = "shopify_id_token";
const EXPIRES_AT = "shopify_token_expires_at";
const REFRESH_TOKEN = "shopify_refresh_token";

export type TokenPayload = {
  access_token: string;
  id_token?: string;
  refresh_token?: string;
  expires_in?: number;
};

const isBrowser = () => typeof window !== "undefined";

function read(key: string) {
  if (!isBrowser()) return null;
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage unavailable */
  }
}

export function saveSession(token: TokenPayload) {
  write(ACCESS_TOKEN, token.access_token);
  if (token.id_token) write(ID_TOKEN, token.id_token);
  if (token.refresh_token) write(REFRESH_TOKEN, token.refresh_token);
  if (token.expires_in) write(EXPIRES_AT, String(Date.now() + token.expires_in * 1000));
  emitAuthChange();
}

export const getAccessToken = () => read(ACCESS_TOKEN);
export const getIdToken = () => read(ID_TOKEN);
const getRefreshToken = () => read(REFRESH_TOKEN);

export function hasSession() {
  return Boolean(getAccessToken() || getRefreshToken());
}

function isTokenExpired(bufferSeconds = 60) {
  const expiresAt = Number(read(EXPIRES_AT));
  if (!expiresAt) return false;
  return expiresAt <= Date.now() + bufferSeconds * 1000;
}

let refreshing: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken || !SHOPIFY_CONFIG.customerClientId) {
    clearSession();
    return null;
  }

  const discovery = await getAuthDiscovery();
  const res = await fetch(discovery.token_endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      client_id: SHOPIFY_CONFIG.customerClientId,
      refresh_token: refreshToken,
    }).toString(),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok || !data?.access_token) {
    clearSession();
    return null;
  }

  saveSession(data);
  return data.access_token as string;
}

/** Returns a usable access token, refreshing it if it has expired. */
export async function getValidAccessToken() {
  const token = getAccessToken();
  if (token && !isTokenExpired()) return token;
  if (!getRefreshToken()) {
    if (token) clearSession(); // expired and can't be refreshed
    return null;
  }

  refreshing ??= refreshAccessToken().finally(() => {
    refreshing = null;
  });
  return refreshing;
}

export function clearSession() {
  if (!isBrowser()) return;
  [ACCESS_TOKEN, ID_TOKEN, EXPIRES_AT, REFRESH_TOKEN].forEach((k) => {
    try {
      localStorage.removeItem(k);
    } catch {
      /* ignore */
    }
  });
  emitAuthChange();
}

export function emitAuthChange() {
  if (isBrowser()) window.dispatchEvent(new Event(AUTH_EVENT));
}
