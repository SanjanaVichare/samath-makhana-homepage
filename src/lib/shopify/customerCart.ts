import { shopifyCustomerQuery } from "./customer";
import type { Cart } from "./cart";

export type SavedCartLine = {
    merchandiseId: string;
    quantity: number;
};

type Metafield = {
    value: string;
    compareDigest: string;
};

export class CartConflictError extends Error {
    constructor() {
        super("Your cart changed on another device. Please reload the page.");
        this.name = "CartConflictError";
    }
}

const READ_CART = `
  query ReadSavedCart {
    customer {
      id
      metafield(namespace: "pram", key: "saved_cart") {
        value
        compareDigest
      }
    }
  }
`;

const SAVE_CART = `
  mutation SaveCustomerCart($fields: [MetafieldsSetInput!]!) {
    metafieldsSet(metafields: $fields) {
      metafields {
        value
        compareDigest
      }
      userErrors {
        field
        message
        code
      }
    }
  }
`;

export async function readCustomerCart() {
    const data = await shopifyCustomerQuery<{
        customer: {
            id: string;
            metafield: Metafield | null;
        } | null;
    }>(READ_CART);

    if (!data.customer) {
        throw new Error("Please sign in to load your cart.");
    }

    const field = data.customer.metafield;

    if (!field) {
        return {
            customerId: data.customer.id,
            lines: [] as SavedCartLine[],
            digest: null as string | null,
        };
    }

    const parsed = JSON.parse(field.value);

    if (
        !Array.isArray(parsed?.lines) ||
        !parsed.lines.every(
            (line: SavedCartLine) =>
                line &&
                typeof line.merchandiseId === "string" &&
                /^gid:\/\/shopify\/ProductVariant\/\d+$/.test(line.merchandiseId) &&
                Number.isInteger(line.quantity) &&
                line.quantity > 0,
        )
    ) {
        throw new Error("The saved cart could not be read.");
    }

    return {
        customerId: data.customer.id,
        lines: parsed.lines as SavedCartLine[],
        digest: field.compareDigest as string | null,
    };
}

export async function saveCustomerCart(
    customerId: string,
    cart: Cart | null,
    digest: string | null,
): Promise<string> {
    const lines: SavedCartLine[] =
        cart?.lines.map((line) => ({
            merchandiseId: line.variantId,
            quantity: line.quantity,
        })) ?? [];

    const data = await shopifyCustomerQuery<{
        metafieldsSet: {
            metafields: Metafield[];
            userErrors: {
                message: string;
                code: string;
            }[];
        };
    }>(SAVE_CART, {
        fields: [
            {
                ownerId: customerId,
                namespace: "pram",
                key: "saved_cart",
                type: "json",
                value: JSON.stringify({ lines }),
                compareDigest: digest,
            },
        ],
    });

    const result = data.metafieldsSet;

    if (result.userErrors.some((error) => error.code === "STALE_OBJECT")) {
        throw new CartConflictError();
    }

    if (result.userErrors.length) {
        throw new Error(result.userErrors.map((error) => error.message).join(", "));
    }

    const nextDigest = result.metafields[0]?.compareDigest;

    if (!nextDigest) {
        throw new Error("Shopify could not confirm your saved cart.");
    }

    return nextDigest;
}