import { shopifyCustomerQuery } from "./customer";
import type { Cart } from "./cart";

export type SavedCartLine = {
    merchandiseId: string;
    quantity: number;
};

export type SavedCustomerCart = {
    lines: SavedCartLine[];
    digest: string | null;
};

type Metafield = {
    value: string;
    compareDigest: string;
};

type CustomerCartResponse = {
    customer: {
        id: string;
        metafield: Metafield | null;
    } | null;
};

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
  mutation SaveCart($fields: [MetafieldsSetInput!]!) {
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

export async function readCustomerCart(): Promise<{
    customerId: string;
    cart: SavedCustomerCart;
}> {
    const data = await shopifyCustomerQuery<CustomerCartResponse>(
        READ_CART
    );

    if (!data.customer) {
        throw new Error("Please sign in to load your saved cart.");
    }

    const field = data.customer.metafield;

    if (!field) {
        return {
            customerId: data.customer.id,
            cart: { lines: [], digest: null },
        };
    }

    const parsed = JSON.parse(field.value);

    if (
        !Array.isArray(parsed.lines) ||
        !parsed.lines.every(
            (line: SavedCartLine) =>
                typeof line.merchandiseId === "string" &&
                Number.isInteger(line.quantity) &&
                line.quantity > 0
        )
    ) {
        throw new Error("Your saved cart could not be read.");
    }

    return {
        customerId: data.customer.id,
        cart: {
            lines: parsed.lines,
            digest: field.compareDigest,
        },
    };
}

export class CartConflictError extends Error { }

export async function saveCustomerCart(
    customerId: string,
    cart: Cart | null,
    digest: string | null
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

    if (
        result.userErrors.some(
            (error) => error.code === "STALE_OBJECT"
        )
    ) {
        throw new CartConflictError(
            "Your cart changed on another device. Please reload it."
        );
    }

    if (result.userErrors.length) {
        throw new Error(
            result.userErrors.map((error) => error.message).join(", ")
        );
    }

    const nextDigest = result.metafields[0]?.compareDigest;

    if (!nextDigest) {
        throw new Error("Shopify did not confirm the saved cart.");
    }

    return nextDigest;
}