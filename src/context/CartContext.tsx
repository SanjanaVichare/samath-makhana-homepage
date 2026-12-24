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

import { getProduct } from "@/data/products";
import * as cartApi from "@/lib/shopify/cart";
import type { Cart } from "@/lib/shopify/cart";
import { isStorefrontConfigured } from "@/lib/shopify/config";
import { findVariant, getCatalog, normalizeWeight } from "@/lib/shopify/products";
import { useAuth } from "@/context/AuthContext";

import {
  readCustomerCart,
  saveCustomerCart,
  CartConflictError,
} from "@/lib/shopify/customerCart";

export type CartItem = {
  /** product handle (same as `id` in src/data/products.ts) */
  id: string;
  name: string;
  /** unit price from Shopify */
  price: number;
  image: string;
  weight: string;
  qty: number;
  lineId: string;
  variantId: string;
};

type AddInput = { id: string; name: string; price: number; image: string; weight: string };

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
  /** true while a cart request is running */
  busy: boolean;
  /** true until the saved cart has been loaded on first visit */
  loading: boolean;
};

const Ctx = createContext<CartCtx | null>(null);
const CART_ID_KEY = "PRAM_shopify_cart_id";
const LEGACY_KEY = "PRAM_cart_v1";


function readCartId() {
  try {
    return localStorage.getItem(CART_ID_KEY);
  } catch {
    return null;
  }
}

function writeCartId(id: string | null) {
  try {
    if (id) localStorage.setItem(CART_ID_KEY, id);
    else localStorage.removeItem(CART_ID_KEY);
  } catch {
    /* ignore */
  }
}

function errorMessage(err: unknown) {
  return err instanceof Error ? err.message : "Something went wrong. Please try again.";
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const cartRef = useRef<Cart | null>(null);
  // serialise cart mutations so quick clicks don't race each other
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const { status, customer } = useAuth();

  const customerIdRef = useRef<string | null>(null);
  const cartDigestRef = useRef<string | null>(null);
  const commit = useCallback((next: Cart | null) => {
    cartRef.current = next;
    setCart(next);
    writeCartId(next?.id ?? null);
  }, []);


  async function restoreAccountCart() {
    const saved = await readCustomerCart();

    customerIdRef.current = saved.customerId;
    cartDigestRef.current = saved.cart.digest;

    if (saved.cart.lines.length === 0) {
      cartRef.current = null;
      setCart(null);
      return;
    }

    const restored = await cartApi.createCart(
      saved.cart.lines
    );

    cartRef.current = restored;
    setCart(restored);
  }

  // Load the saved cart on first visit. A cart that was checked out (order placed)
  // or expired comes back as null, so the shopper simply starts a fresh one.
  useEffect(() => {
    try {
      localStorage.removeItem(LEGACY_KEY);
    } catch {
      /* ignore */
    }
    const id = readCartId();
    if (!id || !isStorefrontConfigured()) {
      setLoading(false);
      return;
    }
    cartApi
      .getCart(id)
      .then((c) => commit(c))
      .catch((err) => {
        console.error("Could not load cart:", err);
      })
      .finally(() => setLoading(false));
  }, [commit]);

  const run = useCallback(<T,>(task: () => Promise<T>) => {
    const next = queue.current.then(async () => {
      setBusy(true);
      try {
        return await task();
      } finally {
        setBusy(false);
      }
    });
    queue.current = next.catch(() => undefined);
    return next;
  }, []);

  const findLine = (id: string, weight: string) =>
    cartRef.current?.lines.find(
      (l) => l.handle === id && normalizeWeight(l.weight) === normalizeWeight(weight),
    );

  const add = useCallback<CartCtx["add"]>(
    (item, qty = 1) =>
      run(async () => {
        try {
          const catalog = await getCatalog();
          const variant = findVariant(catalog, item.id, item.weight);
          if (!variant) {
            throw new Error(`${item.name} (${item.weight}) isn't available online yet.`);
          }
          if (!variant.availableForSale) {
            throw new Error(`${item.name} (${item.weight}) is out of stock.`);
          }
          const lines = [{ merchandiseId: variant.id, quantity: qty }];
          const current = cartRef.current;
          let next: Cart;
          try {
            next = current ? await cartApi.addLines(current.id, lines) : await cartApi.createCart(lines);
          } catch (err) {
            // stale/expired cart id → start a new cart
            if (!current) throw err;
            next = await cartApi.createCart(lines);
          }
          commit(next);
          toast.success(`Added ${item.name} (${item.weight}) to cart`);
        } catch (err) {
          console.error(err);
          toast.error(errorMessage(err));
        }
      }),
    [run, commit],
  );

  const setQty = useCallback<CartCtx["setQty"]>(
    (id, weight, qty) =>
      run(async () => {
        const line = findLine(id, weight);
        const current = cartRef.current;
        if (!line || !current) return;
        try {
          commit(
            qty <= 0
              ? await cartApi.removeLines(current.id, [line.id])
              : await cartApi.updateLines(current.id, [{ id: line.id, quantity: qty }]),
          );
        } catch (err) {
          console.error(err);
          toast.error(errorMessage(err));
        }
      }),
    [run, commit],
  );

  const remove = useCallback<CartCtx["remove"]>((id, weight) => setQty(id, weight, 0), [setQty]);

  const clear = useCallback<CartCtx["clear"]>(
    () =>
      run(async () => {
        const current = cartRef.current;
        if (!current || current.lines.length === 0) return;
        try {
          commit(await cartApi.removeLines(current.id, current.lines.map((l) => l.id)));
        } catch (err) {
          console.error(err);
          commit(null);
        }
      }),
    [run, commit],
  );

  const value = useMemo<CartCtx>(() => {
    const items: CartItem[] = (cart?.lines ?? []).map((l) => {
      const local = getProduct(l.handle);
      const localSize = local?.sizes.find((s) => normalizeWeight(s.weight) === normalizeWeight(l.weight));
      return {
        id: l.handle,
        name: local?.name ?? l.productTitle,
        price: l.unitPrice,
        image: localSize?.image ?? local?.images[0] ?? l.image ?? "",
        weight: l.weight,
        qty: l.quantity,
        lineId: l.id,
        variantId: l.variantId,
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
  }, [cart, busy, loading, add, remove, setQty, clear]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
  async function syncAccountCart(next: Cart | null) {
    if (!customerIdRef.current) return;

    const digest = await saveCustomerCart(
      customerIdRef.current,
      next,
      cartDigestRef.current
    );

    cartDigestRef.current = digest;
  }
}

export function useCart() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}

