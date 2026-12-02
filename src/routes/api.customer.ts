import { createFileRoute } from "@tanstack/react-router";

import SHOPIFY_CONFIG from "@/lib/shopify/config";
import { getCustomerApiDiscovery } from "@/lib/shopify/discovery";

/**
 * Tiny same-origin relay for the Shopify Customer Account GraphQL API.
 * Browsers can't reliably call that API directly (CORS), so the site's own
 * server forwards the request with the shopper's access token. Nothing is
 * stored here; it only works with a valid token from Shopify's login.
 */
export const Route = createFileRoute("/api/customer")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = request.headers.get("authorization");
        if (!token) return Response.json({ errors: [{ message: "Not logged in" }] }, { status: 401 });

        const body = await request.text();
        if (body.length > 20_000) {
          return Response.json({ errors: [{ message: "Request too large" }] }, { status: 413 });
        }

        try {
          const discovery = await getCustomerApiDiscovery();
          const endpoint = discovery.graphql_api.replace(
            /\/api\/[^/]+\/graphql/,
            `/api/${SHOPIFY_CONFIG.apiVersion}/graphql`,
          );

          const upstream = await fetch(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
              Authorization: token,
              "User-Agent": "samarth-makhana-storefront",
            },
            body,
          });

          return new Response(await upstream.text(), {
            status: upstream.status,
            headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
          });
        } catch (err) {
          console.error("Customer API relay failed:", err);
          return Response.json({ errors: [{ message: "Could not reach Shopify" }] }, { status: 502 });
        }
      },
    },
  },
});
