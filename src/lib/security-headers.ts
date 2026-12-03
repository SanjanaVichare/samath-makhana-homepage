// Security headers added to every server-rendered response (see src/server.ts).
//
// If you add a new third-party service (analytics, payment widget, chat, video
// embed, image CDN…), add its domain to the matching directive below, otherwise
// the browser will block it. Open DevTools → Console to see what was blocked.

const SHOPIFY_STORE_DOMAIN = import.meta.env.VITE_SHOPIFY_STORE_DOMAIN as string | undefined;

const shopifyOrigins = [
  "https://*.myshopify.com",
  "https://shopify.com",
  "https://*.shopify.com",
  ...(SHOPIFY_STORE_DOMAIN ? [`https://${SHOPIFY_STORE_DOMAIN}`] : []),
];

const csp = [
  "default-src 'self'",
  // TanStack Start injects small inline scripts for hydration, so 'unsafe-inline'
  // is needed. External scripts are still limited to the hosts listed here.
  "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "img-src 'self' data: blob: https://cdn.shopify.com",
  `connect-src 'self' ${shopifyOrigins.join(" ")}`,
  // Google Maps on /contact and the Cloudflare Turnstile widget
  "frame-src https://www.google.com https://challenges.cloudflare.com",
  // Lets Lovable's editor preview the site; blocks every other site from framing it (clickjacking)
  "frame-ancestors 'self' https://lovable.dev https://*.lovable.dev https://*.lovable.app",
  "form-action 'self' https://*.myshopify.com https://shopify.com https://*.shopify.com",
  "base-uri 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

export const SECURITY_HEADERS: Record<string, string> = {
  "Content-Security-Policy": csp,
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "Cross-Origin-Opener-Policy": "same-origin-allow-popups",
};

export function withSecurityHeaders(response: Response): Response {
  // Headers are only added in production builds so the local dev server and
  // Lovable's sandbox keep working without restrictions.
  if (!import.meta.env.PROD) return response;

  let headers: Headers;
  try {
    headers = new Headers(response.headers);
  } catch {
    return response;
  }
  for (const [name, value] of Object.entries(SECURITY_HEADERS)) {
    if (!headers.has(name)) headers.set(name, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
