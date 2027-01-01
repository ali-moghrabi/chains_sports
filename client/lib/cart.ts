"use client";

import { useSyncExternalStore } from "react";
import { api } from "./api";
import { MOST_LINES } from "./cart-limit";
import type { StoreCard, StoreOptions } from "./store-api";

/** One product in one color and size. Prices are in US cents. */
export type CartLine = {
  slug: string;
  name: string;
  color: string | null;
  size: string | null;
  photo: string | null;
  price: number;
  /** The price before the shop changed it while this was in the cart. */
  oldPrice?: number;
  /** How many can be ordered at once. 0: sold out, or no longer in the store. */
  available: number;
  quantity: number;
};

const KEY = "chains-cart";
const EMPTY: CartLine[] = [];

export const lineId = ({ slug, color, size }: Pick<CartLine, "slug" | "color" | "size">) => JSON.stringify([slug, color, size]);
export const countItems = (lines: CartLine[]) => lines.reduce((sum, { available, quantity }) => sum + (available && quantity), 0);
export const subtotal = (lines: CartLine[]) =>
  lines.reduce((sum, { available, quantity, price }) => sum + (available && quantity * price), 0);

/*
 * The cart lives in the browser, so adding and changing never wait for a server, and the store's
 * pages stay the same for everyone and can be kept ready. Only components that call useCart()
 * draw again when it changes.
 */
let lines: CartLine[] | undefined;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());

const text = (value: unknown) => typeof value === "string" && value !== "";
const whole = (value: unknown, min: number) => Number.isSafeInteger(value) && (value as number) >= min;

/** The saved text can be from an older version of the store, or changed by hand. */
const isLine = (line: Partial<CartLine> | null) =>
  !!line &&
  text(line.slug) &&
  text(line.name) &&
  [line.color, line.size, line.photo].every((value) => value === null || text(value)) &&
  whole(line.price, 1) &&
  (line.oldPrice === undefined || whole(line.oldPrice, 1)) &&
  whole(line.available, 0) &&
  whole(line.quantity, 1);

function read(): CartLine[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter(isLine).slice(0, MOST_LINES) : EMPTY;
  } catch {
    return EMPTY;
  }
}

function save(next: CartLine[]) {
  lines = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Storage is full or turned off. The cart then lasts until the page is closed.
  }
  tell();
}

const current = () => (lines ??= read());

function reload() {
  lines = undefined;
  tell();
}
// Changed in another tab. A page that comes back with the back button may have missed that.
const onStorage = (e: StorageEvent) => (e.key === KEY || e.key === null) && reload();
const onPageShow = (e: PageTransitionEvent) => e.persisted && reload();

function subscribe(listener: () => void) {
  if (!listeners.size) {
    window.addEventListener("storage", onStorage);
    window.addEventListener("pageshow", onPageShow);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size) return;
    window.removeEventListener("storage", onStorage);
    window.removeEventListener("pageshow", onPageShow);
  };
}

export const useCart = () => useSyncExternalStore(subscribe, current, () => EMPTY);

/** The same product, color and size again only raises its quantity. false: the cart is full. */
export function addToCart(added: CartLine): boolean {
  const id = lineId(added);
  const cart = current();
  const same = cart.find((line) => lineId(line) === id);
  if (!same && cart.length >= MOST_LINES) return false;
  const quantity = Math.min((same?.quantity ?? 0) + added.quantity, added.available);
  const line = { ...added, quantity };
  save(same ? cart.map((other) => (other === same ? line : other)) : [line, ...cart]);
  return true;
}

export const setQuantity = (id: string, quantity: number) =>
  save(
    current().map((line) =>
      lineId(line) === id ? { ...line, quantity: Math.max(1, Math.min(quantity, line.available)) } : line,
    ),
  );

export const removeLine = (id: string) => save(current().filter((line) => lineId(line) !== id));
export const emptyCart = () => save(EMPTY);

/** Today's prices and stock. Answered by our own app/api/cart, from the pages Next.js already keeps. */
async function loadOptions(slugs: string[]): Promise<StoreOptions[]> {
  const { data } = await api.get<{ products: StoreOptions[] }>("/cart", {
    params: new URLSearchParams(slugs.map((slug) => ["product", slug])),
  });
  return data.products;
}

const FRESH_MS = 60_000;
const kept = new Map<string, { at: number; answer: Promise<StoreOptions | null> }>();

/** The colors, sizes and prices of one product. null: it's no longer in the store. */
export function getOptions(slug: string): Promise<StoreOptions | null> {
  const found = kept.get(slug);
  if (found && Date.now() - found.at < FRESH_MS) return found.answer;
  const answer = loadOptions([slug]).then(([product]) => product ?? null);
  kept.set(slug, { at: Date.now(), answer });
  // A failure is not kept, so the next try asks again.
  answer.catch(() => kept.delete(slug));
  return answer;
}

let checked = { at: 0, slugs: "" };

/** Brings the cart up to date with the shop. At most once a minute for the same products. */
export async function checkCart() {
  const slugs = [...new Set(current().map((line) => line.slug))].sort();
  const asked = slugs.join();
  if (!asked || (checked.slugs === asked && Date.now() - checked.at < FRESH_MS)) return;
  checked = { at: Date.now(), slugs: asked };

  let products;
  try {
    products = new Map((await loadOptions(slugs)).map((product) => [product.slug, product]));
  } catch {
    // The cart still works with what it knows, and the backend checks every order again.
    checked.at = 0;
    return;
  }

  // The cart may have changed meanwhile, so this starts from how it is now.
  const next = current().map((line): CartLine => {
    if (!slugs.includes(line.slug)) return line;
    const product = products.get(line.slug);
    const variant = product?.variants.find(({ color, size }) => color === line.color && size === line.size);
    if (!product || !variant) return { ...line, available: 0 };
    const { price, available } = variant;
    const before = line.oldPrice ?? line.price;
    return {
      ...line,
      name: product.name,
      photo: product.photos[0] ?? null,
      price,
      oldPrice: before === price ? undefined : before,
      available,
      quantity: available ? Math.min(line.quantity, available) : line.quantity,
    };
  });
  if (JSON.stringify(next) !== JSON.stringify(current())) save(next);
}

/** What the backend says is different now from what the shopper saw. `price` is null when it left the store. */
export type LineChange = Pick<CartLine, "slug" | "color" | "size" | "available"> & { price: number | null };

/** Brings one line up to date, and remembers the price it had. */
export function withChange(line: CartLine, changes: LineChange[]): CartLine {
  const change = changes.find((one) => lineId(one) === lineId(line));
  if (!change) return line;
  const { available } = change;
  const price = change.price ?? line.price;
  const before = line.oldPrice ?? line.price;
  return {
    ...line,
    price,
    oldPrice: before === price ? undefined : before,
    available,
    quantity: available ? Math.min(line.quantity, available) : line.quantity,
  };
}

export const changeLines = (changes: LineChange[]) => save(current().map((line) => withChange(line, changes)));

/** What slides in from the right: the cart, or the choices of a product whose + was pressed. */
type Drawer = "cart" | { choose: StoreCard } | null;
let drawer: Drawer = null;
const drawerListeners = new Set<() => void>();

export function openDrawer(next: Drawer) {
  drawer = next;
  drawerListeners.forEach((listener) => listener());
}

export const useDrawer = () =>
  useSyncExternalStore(
    (listener) => {
      drawerListeners.add(listener);
      return () => drawerListeners.delete(listener);
    },
    () => drawer,
    () => null,
  );
