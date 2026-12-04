import { useQuery } from "@tanstack/react-query";

import type { Product, ProductSize } from "@/data/products";
import { isStorefrontConfigured } from "@/lib/shopify/config";
import { findVariant, getCatalog, type Catalog } from "@/lib/shopify/products";

export type LiveSize = ProductSize & {
  compareAtPrice: number | null;
  /** false when Shopify says sold out or the size isn't set up in Shopify */
  available: boolean;
  /** true once the price has come from Shopify */
  live: boolean;
};

export function useCatalog() {
  return useQuery({
    queryKey: ["shopify-catalog"],
    queryFn: getCatalog,
    enabled: typeof window !== "undefined" && isStorefrontConfigured(),
    staleTime: 5 * 60 * 1000,
  });
}

export function mergeSizes(product: Product, catalog?: Catalog): LiveSize[] {
  return product.sizes.map((s) => {
    const v = catalog ? findVariant(catalog, product.id, s.weight) : undefined;
    return {
      ...s,
      price: v ? v.price : s.price,
      compareAtPrice: v?.compareAtPrice && v.compareAtPrice > v.price ? v.compareAtPrice : null,
      available: catalog ? Boolean(v?.availableForSale) : true,
      live: Boolean(v),
    };
  });
}

/** The product's sizes with price / sale price / stock taken from Shopify when loaded. */
export function useLiveSizes(product: Product): LiveSize[] {
  const { data } = useCatalog();
  return mergeSizes(product, data);
}
