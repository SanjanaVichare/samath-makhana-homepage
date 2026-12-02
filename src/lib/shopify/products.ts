import { shopifyFetch } from "./client";
import type { ShopifyProduct, ShopifyVariant } from "./types";

/**
 * The site's product pages (copy, nutrition, artwork) stay in src/data/products.ts.
 * Shopify supplies what must be live: variant IDs, prices and stock.
 *
 * Matching rules — set these up in Shopify Admin:
 *  - Product HANDLE  === `id` in src/data/products.ts (e.g. "tangi-tomato-makhana")
 *  - Variant option value (e.g. "Weight": "50g") === `weight` in that product's sizes
 *    (case and spaces are ignored, so "50 g" or "50G" also match)
 */

const PRODUCTS_QUERY = /* GraphQL */ `
  query Catalog($cursor: String) {
    products(first: 100, after: $cursor) {
      pageInfo { hasNextPage endCursor }
      nodes {
        id
        handle
        title
        description
        availableForSale
        images(first: 5) { nodes { url } }
        variants(first: 50) {
          nodes {
            id
            title
            availableForSale
            sku
            price { amount }
            compareAtPrice { amount }
            selectedOptions { name value }
            image { url }
          }
        }
      }
    }
  }
`;

export const normalizeWeight = (value: string) => value.toLowerCase().replace(/\s+/g, "");

function variantWeight(v: any): string {
  const opt =
    v.selectedOptions?.find((o: any) => /weight|size|pack/i.test(o.name)) ?? v.selectedOptions?.[0];
  return normalizeWeight(opt?.value ?? v.title ?? "");
}

function mapProduct(p: any): ShopifyProduct {
  return {
    id: p.id,
    handle: p.handle,
    title: p.title,
    description: p.description,
    availableForSale: p.availableForSale,
    images: (p.images?.nodes ?? []).map((i: any) => i.url),
    variants: (p.variants?.nodes ?? []).map(
      (v: any): ShopifyVariant => ({
        id: v.id,
        title: v.title,
        weight: variantWeight(v),
        price: Number(v.price?.amount ?? 0),
        compareAtPrice: v.compareAtPrice?.amount ? Number(v.compareAtPrice.amount) : null,
        availableForSale: v.availableForSale,
        sku: v.sku ?? null,
        image: v.image?.url ?? null,
      }),
    ),
  };
}

export type Catalog = Map<string, ShopifyProduct>;

let catalogPromise: Promise<Catalog> | null = null;

async function loadCatalog(): Promise<Catalog> {
  const catalog: Catalog = new Map();
  let cursor: string | null = null;
  do {
    const data: any = await shopifyFetch(PRODUCTS_QUERY, { cursor });
    for (const node of data.products.nodes) {
      const p = mapProduct(node);
      catalog.set(p.handle, p);
    }
    cursor = data.products.pageInfo.hasNextPage ? data.products.pageInfo.endCursor : null;
  } while (cursor);
  return catalog;
}

/** All products published to the Headless channel, keyed by handle (cached per page load). */
export function getCatalog(): Promise<Catalog> {
  if (!catalogPromise) {
    catalogPromise = loadCatalog();
    catalogPromise.catch(() => {
      catalogPromise = null;
    });
  }
  return catalogPromise;
}

export function findVariant(catalog: Catalog, handle: string, weight: string) {
  const product = catalog.get(handle);
  if (!product) return undefined;
  const w = normalizeWeight(weight);
  return product.variants.find((v) => v.weight === w) ?? (product.variants.length === 1 ? product.variants[0] : undefined);
}
