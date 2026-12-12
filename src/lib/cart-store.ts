"use client";

import { useSyncExternalStore } from "react";
import type { Plant, Size } from "./types";

export type CartItem = {
  code: string;
  name: string;
  tamilName: string;
  image: string;
  size: Size;
  /** Display price only. Checkout must re-price from the database. */
  price: number;
  qty: number;
  stockQty: number;
};

type CartState = { items: CartItem[]; open: boolean };

const KEY = "happyleaf.cart.v1";
const EMPTY: CartState = { items: [], open: false };
const listeners = new Set<() => void>();
let state: CartState | null = null;

function load(): CartItem[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    if (!Array.isArray(saved)) return [];
    return saved.filter(
      (i): i is CartItem =>
        typeof i?.code === "string" && typeof i.price === "number" && Number.isInteger(i.qty) && i.qty > 0,
    );
  } catch {
    return [];
  }
}

const read = () => (state ??= { items: load(), open: false });

function write(next: CartState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next.items));
  } catch {
    // Storage can be blocked; the cart then lasts until the page closes.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    state = { items: load(), open: read().open };
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Units of one plant across all its sizes, which share the same stock. */
export const unitsInCart = (items: CartItem[], code: string) =>
  items.reduce((n, i) => (i.code === code ? n + i.qty : n), 0);

/** Adds up to the remaining stock and returns how many units were added. */
export function addToCart(plant: Plant, size: Size, qty = 1): number {
  const { items, open } = read();
  const added = Math.min(qty, plant.stockQty - unitsInCart(items, plant.code));
  if (!plant.inStock || added <= 0) return 0;

  const exists = items.some((i) => i.code === plant.code && i.size === size);
  const line = {
    code: plant.code,
    name: plant.name,
    tamilName: plant.tamilName,
    image: plant.image,
    size,
    price: plant.prices[size],
    stockQty: plant.stockQty,
  };
  write({
    open,
    items: exists
      ? items.map((i) => (i.code === plant.code && i.size === size ? { ...i, ...line, qty: i.qty + added } : i))
      : [...items, { ...line, qty: added }],
  });
  return added;
}

export function setQty(code: string, size: Size, qty: number) {
  const { items, open } = read();
  write({
    open,
    items: items.flatMap((i) => {
      if (i.code !== code || i.size !== size) return [i];
      const limit = i.stockQty - (unitsInCart(items, code) - i.qty);
      const next = Math.min(qty, limit);
      return next > 0 ? [{ ...i, qty: next }] : [];
    }),
  });
}

export const clearCart = () => write({ items: [], open: false });

/** Replaces stale display prices with the ones the server quoted. */
export function refreshPrices(prices: { code: string; size: Size; price: number }[]) {
  const { items, open } = read();
  write({
    open,
    items: items.map((i) => ({ ...i, price: prices.find((p) => p.code === i.code && p.size === i.size)?.price ?? i.price })),
  });
}

export const setCartOpen = (open: boolean) => write({ ...read(), open });

export const useCart = () => useSyncExternalStore(subscribe, read, () => EMPTY);
