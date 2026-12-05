"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { PricePreviewRequest } from "@/lib/api";

/**
 * The cart kept by the API (SF-CART-01; docs/approvals/cart-coupon-approval.md).
 * Requests go to this site's own /api/* address, which passes them to the API
 * (next.config.ts), so the API's cart cookie belongs to this site.
 * Prices, the coupon discount and totals all come from the server.
 */

export type CartLine = {
  id: string;
  product: { slug: string; name: string; imageUrl: string | null } | null;
  spec: {
    options: { group: string; label: string; choices: { key: string; label: string }[] }[];
    quantity: number | null;
    sizes: Record<string, number> | null;
    unit: { one: string; many: string };
  } | null;
  price: { quantity: number; subtotal: string; gstRate: string; gst: string; total: string } | null;
  priceChanged: boolean;
  previousTotal: string;
  discount: string;
  problem: string | null;
};

export type ServerCart = {
  items: CartLine[];
  subtotal: string;
  discount: string;
  coupon: { code: string; valid: boolean; discount: string; message: string | null } | null;
  gst: string;
  shipping: string | null;
  total: string;
  canCheckout: boolean;
};

export type CartState =
  | { status: "loading"; cart: ServerCart | null }
  | { status: "ready"; cart: ServerCart }
  | { status: "error"; cart: ServerCart | null; message: string };

export class CartError extends Error {
  constructor(
    message: string,
    readonly code: string | null,
    readonly status: number,
  ) {
    super(message);
  }
}

const BASE = "/api/v1/cart";
const COUNT_KEY = "omp-cart-count";
const COUNT_EVENT = "omp-cart-count-change";
const UNREACHABLE = "We can't reach your cart right now. Please try again in a moment.";

const INITIAL: CartState = { status: "loading", cart: null };
let state: CartState = INITIAL;
let loaded = false;
const listeners = new Set<() => void>();

function setState(next: CartState) {
  state = next;
  if (next.cart) storeCount(next.cart.items.length);
  for (const listener of listeners) listener();
}

function isCart(value: unknown): value is ServerCart {
  const v = value as ServerCart;
  return typeof v === "object" && v !== null && Array.isArray(v.items) && typeof v.total === "string";
}

async function request(path: string, init: RequestInit = {}): Promise<ServerCart> {
  let response: Response;
  try {
    response = await fetch(`${BASE}${path}`, {
      ...init,
      credentials: "same-origin",
      cache: "no-store",
      headers: { accept: "application/json", ...(init.body ? { "content-type": "application/json" } : {}) },
    });
  } catch {
    throw new CartError(UNREACHABLE, null, 0);
  }
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const problem = (data ?? {}) as { title?: string; code?: string };
    throw new CartError(
      response.status >= 500 || !problem.title ? UNREACHABLE : problem.title,
      problem.code ?? null,
      response.status,
    );
  }
  if (!isCart(data)) throw new CartError(UNREACHABLE, null, response.status);
  return data;
}

/** Runs a cart change; the cart shown stays the last good one if it fails. */
async function change(path: string, init: RequestInit): Promise<ServerCart> {
  const cart = await request(path, init);
  setState({ status: "ready", cart });
  return cart;
}

export async function refreshCart() {
  loaded = true;
  setState({ status: "loading", cart: state.cart });
  try {
    setState({ status: "ready", cart: await request("") });
  } catch (error) {
    setState({ status: "error", cart: state.cart, message: (error as Error).message });
  }
}

/** Adds a configured product (priced on the server). Returns the new line's id. */
export async function addCartItem(body: PricePreviewRequest): Promise<string | null> {
  const before = new Set((state.cart?.items ?? []).map((item) => item.id));
  const cart = await change("/items", { method: "POST", body: JSON.stringify(body) });
  const added = cart.items.filter((item) => !before.has(item.id));
  return added.at(-1)?.id ?? cart.items.at(-1)?.id ?? null;
}

export const removeCartItem = (id: string) => change(`/items/${encodeURIComponent(id)}`, { method: "DELETE" });
export const applyCoupon = (code: string) => change("/coupon", { method: "POST", body: JSON.stringify({ code }) });
export const removeCoupon = () => change("/coupon", { method: "DELETE" });

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** The server cart; loads it the first time a component asks. */
export function useServerCart(): CartState {
  const current = useSyncExternalStore(
    subscribe,
    () => state,
    () => INITIAL,
  );
  useEffect(() => {
    if (!loaded) void refreshCart();
  }, []);
  return current;
}

// The header badge shows the last known number of items without asking the server on every page.
function storeCount(count: number) {
  try {
    window.localStorage.setItem(COUNT_KEY, String(count));
  } catch {
    // Storage blocked: the badge just won't show.
  }
  window.dispatchEvent(new Event(COUNT_EVENT));
}

function readCount() {
  try {
    return Number(window.localStorage.getItem(COUNT_KEY)) || 0;
  } catch {
    return 0;
  }
}

function subscribeCount(callback: () => void) {
  window.addEventListener(COUNT_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(COUNT_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function useCartCount(): number {
  return useSyncExternalStore(subscribeCount, readCount, () => 0);
}
