import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { toast } from "sonner";

import { useAuth } from "@/context/AuthContext";
import { getProduct } from "@/data/products";

import * as cartApi from "@/lib/shopify/cart";
import type { Cart } from "@/lib/shopify/cart";

import { isStorefrontConfigured } from "@/lib/shopify/config";

import {
  findVariant,
  getCatalog,
  normalizeWeight,
} from "@/lib/shopify/products";

import {
  readCustomerCart,
  saveCustomerCart,
  CartConflictError,
} from "@/lib/shopify/customerCart";

export type CartItem = {
  id: string;
  name: string;
  price: number;
  image: string;
  weight: string;
  qty: number;
  lineId: string;
  variantId: string;
};

type AddInput = {
  id: string;
  name: string;
  price: number;
  image: string;
  weight: string;
};

type CartCtx = {
  items: CartItem[];
  add: (item: AddInput, qty?: number) => Promise<void>;
  remove: (id: string, weight: string) => Promise<void>;
  setQty: (id: string, weight: string, qty: number) => Promise<void>;
  clear: () => Promise<void>;
  count: number;
  subtotal: number;
  checkoutUrl: string | null;
  cartId: string | null;
  busy: boolean;
  loading: boolean;
};

const Ctx = createContext<CartCtx | null>(null);

const CART_ID_KEY = "PRAM_shopify_cart_id";
const LEGACY_KEY = "PRAM_cart_v1";

function readCartId(): string | null {
  try {
    return localStorage.getItem(CART_ID_KEY);
  } catch {
    return null;
  }
}

function writeCartId(id: string | null) {
  try {
    if (id) {
      localStorage.setItem(CART_ID_KEY, id);
    } else {
      localStorage.removeItem(CART_ID_KEY);
    }
  } catch {
    // Browser storage may be unavailable.
  }
}

function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { status, customer } = useAuth();

  const [cart, setCart] = useState<Cart | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);

  const cartRef = useRef<Cart | null>(null);

  const customerIdRef = useRef<string | null>(null);
  const digestRef = useRef<string | null>(null);

  const readyRef = useRef(false);
  const generationRef = useRef(0);

  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const customerId = customer?.id ?? null;

  // Update the visible cart.
  // Only guest carts are stored in browser localStorage.
  const commit = useCallback((next: Cart | null) => {
    cartRef.current = next;
    setCart(next);

    if (!customerIdRef.current) {
      writeCartId(next?.id ?? null);
    }
  }, []);

  // Save authenticated carts to Shopify.
  const persist = useCallback(
    async (next: Cart | null, generation: number) => {
      if (generation !== generationRef.current) {
        throw new Error("Your account changed. Please try again.");
      }

      const accountId = customerIdRef.current;

      if (accountId) {
        try {
          const digest = await saveCustomerCart(
            accountId,
            next,
            digestRef.current,
          );

          if (generation !== generationRef.current) {
            throw new Error("Your account changed.");
          }

          digestRef.current = digest;
        } catch (error) {
          if (generation === generationRef.current) {
            readyRef.current = false;

            toast.error(
              error instanceof CartConflictError
                ? error.message
                : "Your cart could not be synced. Reload to restore your saved cart.",
              {
                duration: 10000,
                action: {
                  label: "Reload",
                  onClick: () => window.location.reload(),
                },
              },
            );
          }

          throw error;
        }
      }

      if (generation === generationRef.current) {
        commit(next);
      }
    },
    [commit],
  );

  // Wait for authentication, then load the correct cart.
  useEffect(() => {
    const generation = ++generationRef.current;

    readyRef.current = false;
    customerIdRef.current = null;
    digestRef.current = null;

    cartRef.current = null;

    setCart(null);
    setLoading(true);
    setBusy(false);

    if (status === "loading") {
      return;
    }

    const isCurrent = () => generation === generationRef.current;

    const initialize = async () => {
      try {
        if (!isStorefrontConfigured()) {
          return;
        }

        // Remove the old cart format.
        try {
          localStorage.removeItem(LEGACY_KEY);
        } catch {
          // Storage unavailable.
        }

        const browserCartId = readCartId();

        // GUEST CART
        if (status === "unauthenticated") {
          if (browserCartId) {
            const guestCart = await cartApi.getCart(browserCartId);

            if (!isCurrent()) return;

            commit(guestCart);
          }

          if (isCurrent()) {
            readyRef.current = true;
          }

          return;
        }

        // Wait for a verified customer.
        if (!customerId) {
          throw new Error("Could not verify your customer account.");
        }

        // SIGNED-IN CART
        const saved = await readCustomerCart();

        if (!isCurrent()) return;

        if (saved.customerId !== customerId) {
          throw new Error("Customer account changed. Please reload.");
        }

        customerIdRef.current = saved.customerId;
        digestRef.current = saved.digest;

        let restored: Cart | null = null;

        if (saved.lines.length > 0) {
          // Restore products using current Shopify prices.
          restored = await cartApi.createCart(saved.lines);
        } else if (saved.digest === null && browserCartId) {
          // Offer to migrate the existing browser cart once.
          const browserCart = await cartApi.getCart(browserCartId);

          if (!isCurrent()) return;

          if (
            browserCart &&
            browserCart.lines.length > 0 &&
            window.confirm(
              "Save the items currently in this browser's cart to your PRAM account?",
            )
          ) {
            const digest = await saveCustomerCart(
              saved.customerId,
              browserCart,
              null,
            );

            if (!isCurrent()) return;

            digestRef.current = digest;
            restored = browserCart;

            toast.success("Your cart is now synced to your account.");
          }
        }

        if (!isCurrent()) return;

        // Account cart IDs stay out of localStorage.
        writeCartId(null);

        cartRef.current = restored;
        setCart(restored);

        readyRef.current = true;
      } catch (error) {
        if (!isCurrent()) return;

        readyRef.current = false;

        toast.error(
          `Could not load your cart. ${errorMessage(error)}`,
          {
            duration: 10000,
            action: {
              label: "Retry",
              onClick: () => window.location.reload(),
            },
          },
        );
      } finally {
        if (isCurrent()) {
          setLoading(false);
        }
      }
    };

    // Wait for any previous cart operation to finish.
    const initialization = queue.current.then(initialize);

    queue.current = initialization.catch(() => undefined);

    return () => {
      generationRef.current++;
      readyRef.current = false;
    };
  }, [status, customerId, commit]);

  // Run cart operations sequentially.
  const run = useCallback(<T,>(task: (generation: number) => Promise<T>) => {
    const generation = generationRef.current;

    const next = queue.current.then(async () => {
      if (
        generation !== generationRef.current ||
        !readyRef.current
      ) {
        throw new Error("Your cart is still loading. Please reload if it does not appear.");
      }

      setBusy(true);

      try {
        return await task(generation);
      } finally {
        if (generation === generationRef.current) {
          setBusy(false);
        }
      }
    });

    queue.current = next.catch(() => undefined);

    return next;
  }, []);

  const add = useCallback<CartCtx["add"]>(
    async (item, qty = 1) => {
      try {
        await run(async (generation) => {
          if (!Number.isInteger(qty) || qty < 1) {
            throw new Error("Invalid quantity.");
          }

          const catalog = await getCatalog();
          const variant = findVariant(catalog, item.id, item.weight);

          if (!variant) {
            throw new Error(
              `${item.name} (${item.weight}) isn't available online yet.`,
            );
          }

          if (!variant.availableForSale) {
            throw new Error(
              `${item.name} (${item.weight}) is out of stock.`,
            );
          }

          if (generation !== generationRef.current) {
            throw new Error("Your account changed.");
          }

          const lines = [
            {
              merchandiseId: variant.id,
              quantity: qty,
            },
          ];

          const current = cartRef.current;

          const next = current
            ? await cartApi.addLines(current.id, lines)
            : await cartApi.createCart(lines);

          await persist(next, generation);

          toast.success(`Added ${item.name} (${item.weight}) to cart`);
        });
      } catch (error) {
        toast.error(errorMessage(error));
      }
    },
    [run, persist],
  );

  const setQty = useCallback<CartCtx["setQty"]>(
    async (id, weight, qty) => {
      try {
        await run(async (generation) => {
          if (!Number.isInteger(qty) || qty < 0) {
            throw new Error("Invalid quantity.");
          }

          const current = cartRef.current;

          if (!current) return;

          const line = current.lines.find(
            (item) =>
              item.handle === id &&
              normalizeWeight(item.weight) === normalizeWeight(weight),
          );

          if (!line) return;

          const next =
            qty === 0
              ? await cartApi.removeLines(current.id, [line.id])
              : await cartApi.updateLines(current.id, [
                {
                  id: line.id,
                  quantity: qty,
                },
              ]);

          await persist(next, generation);
        });
      } catch (error) {
        toast.error(errorMessage(error));
      }
    },
    [run, persist],
  );

  const remove = useCallback<CartCtx["remove"]>(
    (id, weight) => setQty(id, weight, 0),
    [setQty],
  );

  const clear = useCallback<CartCtx["clear"]>(
    async () => {
      try {
        await run(async (generation) => {
          const current = cartRef.current;

          let next: Cart | null = null;

          if (current && current.lines.length > 0) {
            next = await cartApi.removeLines(
              current.id,
              current.lines.map((line) => line.id),
            );
          }

          await persist(next, generation);
        });
      } catch (error) {
        toast.error(errorMessage(error));
      }
    },
    [run, persist],
  );

  const value = useMemo<CartCtx>(() => {
    const items: CartItem[] = (cart?.lines ?? []).map((line) => {
      const local = getProduct(line.handle);

      const localSize = local?.sizes.find(
        (size) =>
          normalizeWeight(size.weight) === normalizeWeight(line.weight),
      );

      return {
        id: line.handle,
        name: local?.name ?? line.productTitle,
        price: line.unitPrice,
        image:
          localSize?.image ??
          local?.images[0] ??
          line.image ??
          "",
        weight: line.weight,
        qty: line.quantity,
        lineId: line.id,
        variantId: line.variantId,
      };
    });

    return {
      items,
      add,
      remove,
      setQty,
      clear,
      count: cart?.totalQuantity ?? 0,
      subtotal: cart?.subtotal ?? 0,
      checkoutUrl: cart?.checkoutUrl ?? null,
      cartId: cart?.id ?? null,
      busy,
      loading,
    };
  }, [cart, add, remove, setQty, clear, busy, loading]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCart() {
  const context = useContext(Ctx);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
}