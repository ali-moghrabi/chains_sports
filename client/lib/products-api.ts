import { api } from "./api";

export type ProductColor = { name: string; hex: string };

/** Prices are in US cents. `price: null` uses the product's price, `stock: null` means it isn't counted. */
export type ProductVariant = { size: string | null; color: string | null; price: number | null; stock: number | null };

export type ProductInput = {
  name: string;
  /** The backend makes it from the name when it is empty. */
  slug: string;
  code: string | null;
  category: string;
  description: string;
  price: number;
  soldAs: string;
  /** File names. The first one is the main photo. */
  photos: string[];
  colors: ProductColor[];
  sizes: string[];
  variants: ProductVariant[];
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
  featured: boolean;
  visible: boolean;
};

export type Product = ProductInput & { id: string };

/** One row of the dashboard list. */
export type ProductRow = {
  id: string;
  name: string;
  code: string | null;
  category: string;
  photo: string | null;
  priceFrom: number;
  priceTo: number;
  stock: number | null;
  visible: boolean;
  featured: boolean;
};

export type ProductPage = { products: ProductRow[]; total: number; page: number; pages: number };
export type ProductQuery = { search: string; category: string; page: number };

/** The most products the backend deletes in one request. */
export const MAX_DELETE = 200;

const PATH = "/admin/products";

export const photoUrl = (name: string) => `/api/photos/${name}`;

/** Leaves out what isn't used, so the same search always gives the same address. */
export function productParams({ search, category, page }: ProductQuery): string {
  const params = new URLSearchParams();
  if (search) params.set("search", search);
  if (category) params.set("category", category);
  if (page > 1) params.set("page", String(page));
  return params.toString();
}

export const productsApi = {
  list: async (params: string, signal: AbortSignal) => (await api.get<ProductPage>(`${PATH}?${params}`, { signal })).data,
  create: async (input: ProductInput) => (await api.post<{ product: Product }>(PATH, input)).data.product,
  update: async (id: string, input: ProductInput) =>
    (await api.put<{ product: Product }>(`${PATH}/${id}`, input)).data.product,
  remove: async (ids: string[]) => (await api.post<{ deleted: number }>(`${PATH}/delete`, { ids })).data.deleted,
  /** Returns the photo's file name. */
  uploadPhoto: async (photo: Blob) => {
    const form = new FormData();
    form.append("photo", photo, "photo");
    return (await api.post<{ name: string }>("/admin/photos", form, { timeout: 90_000 })).data.name;
  },
};
