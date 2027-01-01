import { cache } from "react";
import type { ProductColor } from "./products-api";
import type { StoreSettings } from "./settings-api";

/** What one product card shows. Prices are in US cents. */
export type StoreCard = {
  slug: string;
  name: string;
  category: string;
  /** The main photo, and the one that shows on hover. */
  photos: string[];
  priceFrom: number;
  priceTo: number;
  soldAs: string;
  colors: ProductColor[];
  sizes: string[];
  isNew: boolean;
  soldOut: boolean;
};

/** `available` is how many can be ordered at once, 10 at most. 0 means sold out. */
export type StoreVariant = { size: string | null; color: string | null; price: number; available: number };

type CategoryLink = { name: string; slug: string };

export type StoreProduct = {
  slug: string;
  name: string;
  code: string | null;
  category: CategoryLink & { parent: CategoryLink | null };
  description: string;
  soldAs: string;
  photos: string[];
  colors: ProductColor[];
  sizes: string[];
  variants: StoreVariant[];
  sizeGuide: string;
  audiences: string[];
  levels: string[];
  apparatus: string[];
  material: string;
  care: string;
  lengthCm: number | null;
  widthCm: number | null;
  heightCm: number | null;
  weightKg: number | null;
  maxUserKg: number | null;
  figCertified: boolean;
  isNew: boolean;
};

/** What someone needs to choose a color and size, and what the cart checks itself against. */
export type StoreOptions = Pick<
  StoreProduct,
  "slug" | "name" | "photos" | "soldAs" | "colors" | "sizes" | "variants" | "sizeGuide"
>;

export type StoreCategory = CategoryLink & { id: string; children: (CategoryLink & { id: string })[] };
export type StorePage = { products: StoreCard[]; total: number; page: number; pages: number };

/** Everything the store shows from the dashboard. /admin/refresh-store clears it after each change there. */
export const CATALOG = "catalog";

/**
 * Loads store data on the Next.js server. The finished pages are kept, so most visits never
 * reach the backend. They are made again after a change in the dashboard, and otherwise
 * at most every 5 minutes. null: it doesn't exist, or it is hidden.
 */
const storeFetch = cache(async <T>(path: string): Promise<T | null> => {
  const response = await fetch(`${process.env.API_URL ?? "http://localhost:4000"}/api${path}`, {
    next: { tags: [CATALOG], revalidate: 300 },
    signal: AbortSignal.timeout(15_000),
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`The backend answered ${response.status} to ${path}`);
  return response.json();
}) as <T>(path: string) => Promise<T | null>;

export const getCategories = async () =>
  (await storeFetch<{ categories: StoreCategory[] }>("/categories"))?.categories ?? [];

export const getProducts = (category: string | null, page: number) =>
  storeFetch<StorePage>(`/products?page=${page}${category ? `&category=${encodeURIComponent(category)}` : ""}`);

/** Lebanese pounds for one dollar. null: the shop shows dollars only. undefined: the backend didn't answer. */
export async function getLbpRate(): Promise<number | null | undefined> {
  try {
    return (await storeFetch<{ lbpRate: number | null }>("/currency"))?.lbpRate;
  } catch {
    // Prices in dollars are enough to go on. RateProvider asks again from the browser.
    return undefined;
  }
}

/** What the store needs from the settings page. undefined: the backend didn't answer, and StoreSettingsProvider asks again. */
export async function getStoreSettings(): Promise<StoreSettings | undefined> {
  try {
    return (await storeFetch<StoreSettings>("/settings")) ?? undefined;
  } catch {
    return undefined;
  }
}

export const getProduct = (slug: string) =>
  storeFetch<{ product: StoreProduct; related: StoreCard[] }>(`/products/${encodeURIComponent(slug)}`);

/** Leaves out the long texts, which the choices and the cart don't need. */
export const options = ({ slug, name, photos, soldAs, colors, sizes, variants, sizeGuide }: StoreProduct): StoreOptions => ({
  slug,
  name,
  photos,
  soldAs,
  colors,
  sizes,
  variants,
  sizeGuide,
});
