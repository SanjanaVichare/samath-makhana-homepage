import { shopifyFetch, ShopifyError } from "./client";

const CART_FIELDS = /* GraphQL */ `
  fragment CartFields on Cart {
    id
    checkoutUrl
    totalQuantity
    cost {
      subtotalAmount { amount currencyCode }
      totalAmount { amount currencyCode }
    }
    lines(first: 100) {
      nodes {
        id
        quantity
        cost { amountPerQuantity { amount } totalAmount { amount } }
        merchandise {
          ... on ProductVariant {
            id
            title
            selectedOptions { name value }
            image { url }
            product { handle title }
          }
        }
      }
    }
  }
`;

export type CartLine = {
  id: string;
  quantity: number;
  unitPrice: number;
  variantId: string;
  variantTitle: string;
  weight: string;
  image: string | null;
  handle: string;
  productTitle: string;
};

export type Cart = {
  id: string;
  checkoutUrl: string;
  totalQuantity: number;
  subtotal: number;
  currencyCode: string;
  lines: CartLine[];
};

function mapCart(c: any): Cart | null {
  if (!c) return null;
  return {
    id: c.id,
    checkoutUrl: c.checkoutUrl,
    totalQuantity: c.totalQuantity,
    subtotal: Number(c.cost?.subtotalAmount?.amount ?? 0),
    currencyCode: c.cost?.subtotalAmount?.currencyCode ?? "INR",
    lines: (c.lines?.nodes ?? []).map((l: any) => {
      const m = l.merchandise ?? {};
      const opt =
        m.selectedOptions?.find((o: any) => /weight|size|pack/i.test(o.name)) ?? m.selectedOptions?.[0];
      return {
        id: l.id,
        quantity: l.quantity,
        unitPrice: Number(l.cost?.amountPerQuantity?.amount ?? 0),
        variantId: m.id,
        variantTitle: m.title,
        weight: opt?.value ?? m.title ?? "",
        image: m.image?.url ?? null,
        handle: m.product?.handle ?? "",
        productTitle: m.product?.title ?? "",
      };
    }),
  };
}

function throwUserErrors(payload: any) {
  const errs = payload?.userErrors ?? [];
  if (errs.length) throw new ShopifyError(errs.map((e: any) => e.message).join(", "));
}

export async function getCart(cartId: string): Promise<Cart | null> {
  const data = await shopifyFetch(
    `${CART_FIELDS} query GetCart($id: ID!) { cart(id: $id) { ...CartFields } }`,
    { id: cartId },
  );
  return mapCart(data.cart);
}

export async function createCart(lines: { merchandiseId: string; quantity: number }[] = []) {
  const data = await shopifyFetch(
    `${CART_FIELDS}
     mutation CartCreate($input: CartInput!) {
       cartCreate(input: $input) { cart { ...CartFields } userErrors { field message } }
     }`,
    { input: { lines } },
  );
  throwUserErrors(data.cartCreate);
  return mapCart(data.cartCreate.cart)!;
}

export async function addLines(cartId: string, lines: { merchandiseId: string; quantity: number }[]) {
  const data = await shopifyFetch(
    `${CART_FIELDS}
     mutation CartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) {
       cartLinesAdd(cartId: $cartId, lines: $lines) { cart { ...CartFields } userErrors { field message } }
     }`,
    { cartId, lines },
  );
  throwUserErrors(data.cartLinesAdd);
  return mapCart(data.cartLinesAdd.cart)!;
}

export async function updateLines(cartId: string, lines: { id: string; quantity: number }[]) {
  const data = await shopifyFetch(
    `${CART_FIELDS}
     mutation CartLinesUpdate($cartId: ID!, $lines: [CartLineUpdateInput!]!) {
       cartLinesUpdate(cartId: $cartId, lines: $lines) { cart { ...CartFields } userErrors { field message } }
     }`,
    { cartId, lines },
  );
  throwUserErrors(data.cartLinesUpdate);
  return mapCart(data.cartLinesUpdate.cart)!;
}

export async function removeLines(cartId: string, lineIds: string[]) {
  const data = await shopifyFetch(
    `${CART_FIELDS}
     mutation CartLinesRemove($cartId: ID!, $lineIds: [ID!]!) {
       cartLinesRemove(cartId: $cartId, lineIds: $lineIds) { cart { ...CartFields } userErrors { field message } }
     }`,
    { cartId, lineIds },
  );
  throwUserErrors(data.cartLinesRemove);
  return mapCart(data.cartLinesRemove.cart)!;
}

/** Pre-fills the shopper's email at checkout when they are logged in. */
export async function setBuyerEmail(cartId: string, email: string) {
  const data = await shopifyFetch(
    `${CART_FIELDS}
     mutation CartBuyerIdentityUpdate($cartId: ID!, $buyerIdentity: CartBuyerIdentityInput!) {
       cartBuyerIdentityUpdate(cartId: $cartId, buyerIdentity: $buyerIdentity) {
         cart { ...CartFields } userErrors { field message }
       }
     }`,
    { cartId, buyerIdentity: { email, countryCode: "IN" } },
  );
  throwUserErrors(data.cartBuyerIdentityUpdate);
  return mapCart(data.cartBuyerIdentityUpdate.cart)!;
}
