import { getAuthDiscovery } from "./discovery";
import { clearSession, getIdToken } from "./session";

/** Clears the local session and ends the Shopify customer session too. */
export async function logout() {
  const idToken = getIdToken();
  clearSession();

  try {
    const discovery = await getAuthDiscovery();
    if (discovery.end_session_endpoint && idToken) {
      const url = new URL(discovery.end_session_endpoint);
      url.searchParams.set("id_token_hint", idToken);
      url.searchParams.set("post_logout_redirect_uri", window.location.origin);
      window.location.href = url.toString();
      return;
    }
  } catch {
    /* fall through to a local-only logout */
  }

  window.location.href = "/";
}
