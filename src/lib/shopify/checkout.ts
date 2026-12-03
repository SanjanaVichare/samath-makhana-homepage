// Real checkout: sends the cart to Shopify and redirects the customer to
// Shopify's hosted checkout.
//
// Why this is secure:
// - Only product variant IDs and quantities are sent. Shopify looks up the real
//   prices, discounts, tax and shipping itself, so editing prices in the
//   browser has no effect on what the customer pays.
// - Card details are entered on Shopify's PCI-compliant checkout page and
//   never touch this website.

import { PRODUCTS } from "@/data/products";
import SHOPIFY_CONFIG from "./config";
import { shopifyFetch, ShopifyError } from "./client";

export type CheckoutLineInput = { id: string; weight: string; qty: number };

const MAX_QTY_PER_LINE = 50;

const PRODUCT_VARIANTS_QUERY = /* GraphQL */ `
  query ProductVariants($handle: String!) {
    product(handle: $handle) {
      id
      variants(first: 50) {
        nodes {
          id
          title
          availableForSale
          selectedOptions {
            value
          }
        }
      }
    }
  }
`;

const CART_CREATE_MUTATION = /* GraphQL */ `
  mutation CartCreate($input: CartInput!) {
    cartCreate(input: $input) {
      cart {
        id
        checkoutUrl
      }
      userErrors {
        field
        message
      }
    }
  }
`;

type VariantNode = {
  id: string;
  title: string;
  availableForSale: boolean;
  selectedOptions: { value: string }[];
};

const normalize = (value: string) => value.toLowerCase().replace(/\s+/g, "");

async function resolveVariantId(line: CheckoutLineInput): Promise<string> {
  const product = PRODUCTS.find((p) => p.id === line.id);
  const size = product?.sizes.find((s) => s.weight === line.weight);

  if (!product || !size) {
    throw new ShopifyError(`"${line.id}" (${line.weight}) is no longer available.`);
  }

  // 1. Explicit mapping in src/data/products.ts (most reliable)
  if (size.shopifyVariantId) return size.shopifyVariantId;

  // 2. Otherwise look the product up in Shopify by handle and match the size
  const data = await shopifyFetch<{
    product: { variants: { nodes: VariantNode[] } } | null;
  }>(PRODUCT_VARIANTS_QUERY, { handle: product.id });

  const variants = data.product?.variants.nodes ?? [];
  const wanted = normalize(line.weight);
  const variant = variants.find(
    (v) =>
      normalize(v.title) === wanted || v.selectedOptions.some((o) => normalize(o.value) === wanted),
  );

  if (!variant) {
    throw new ShopifyError(
      `${product.name} (${line.weight}) isn't set up in the Shopify store yet.`,
    );
  }
  if (!variant.availableForSale) {
    throw new ShopifyError(`${product.name} (${line.weight}) is out of stock.`);
  }
  return variant.id;
}

function isTrustedCheckoutUrl(raw: string): boolean {
  try {
    const url = new URL(raw);
    if (url.protocol !== "https:") return false;
    const host = url.hostname;
    return (
      host === SHOPIFY_CONFIG.storeDomain ||
      host.endsWith(".myshopify.com") ||
      host === "shopify.com" ||
      host.endsWith(".shopify.com") ||
      // Custom checkout domain on your own site, e.g. shop.prammakhana.in
      (typeof window !== "undefined" &&
        host.endsWith(window.location.hostname.replace(/^www\./, "")))
    );
  } catch {
    return false;
  }
}

/** Creates a Shopify cart and sends the browser to Shopify checkout. */
export async function startCheckout(lines: CheckoutLineInput[]): Promise<void> {
  if (lines.length === 0) throw new ShopifyError("Your cart is empty.");

  const merchandise = await Promise.all(
    lines.map(async (line) => ({
      merchandiseId: await resolveVariantId(line),
      quantity: Math.min(MAX_QTY_PER_LINE, Math.max(1, Math.floor(line.qty))),
    })),
  );

  const data = await shopifyFetch<{
    cartCreate: {
      cart: { id: string; checkoutUrl: string } | null;
      userErrors: { field?: string[]; message: string }[];
    };
  }>(CART_CREATE_MUTATION, { input: { lines: merchandise } });

  const { cart, userErrors } = data.cartCreate;
  if (userErrors.length > 0) throw new ShopifyError(userErrors[0].message);
  if (!cart?.checkoutUrl || !isTrustedCheckoutUrl(cart.checkoutUrl)) {
    throw new ShopifyError("Could not start checkout. Please try again.");
  }

  window.location.assign(cart.checkoutUrl);
}
