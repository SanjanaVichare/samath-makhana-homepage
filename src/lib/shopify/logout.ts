import SHOPIFY_CONFIG from "./config";
import { getAuthDiscovery } from "./discovery";
import { clearSession, getIdToken } from "./session";

/**
 * Signs the customer out of this site AND ends their Shopify session.
 * Clears every stored token first, so even if the redirect fails nothing is left behind.
 */
export async function logout() {
  const idToken = getIdToken();

  clearSession();

  let endSessionUrl = SHOPIFY_CONFIG.logoutUrl;
  try {
    endSessionUrl = (await getAuthDiscovery()).end_session_endpoint || endSessionUrl;
  } catch {
    /* fall back to the configured URL */
  }

  if (!endSessionUrl || !idToken) {
    window.location.assign("/");
    return;
  }

  const url = new URL(endSessionUrl);
  url.searchParams.set("id_token_hint", idToken);
  url.searchParams.set("post_logout_redirect_uri", window.location.origin);

  window.location.assign(url.toString());
}
