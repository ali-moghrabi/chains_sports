import type { Metadata } from "next";
import { ProductManager } from "@/components/admin/products/product-manager";
import { adminFetch } from "@/lib/admin-fetch";
import type { Category } from "@/lib/categories-api";
import { type ProductPage, productParams } from "@/lib/products-api";
import { requireAdmin } from "@/lib/require-admin";

export const metadata: Metadata = { title: "Products" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function ProductsPage({ searchParams }: Props) {
  await requireAdmin();
  const params = await searchParams;
  const one = (name: string) => [params[name]].flat()[0] ?? "";

  const { categories } = await adminFetch<{ categories: Category[] }>("/categories");
  // The address can be old or typed by hand, so only what makes sense is used.
  const query = {
    search: one("search").slice(0, 100),
    category: categories.find(({ id }) => id === one("category"))?.id ?? "",
    page: Math.min(Math.max(Math.trunc(Number(one("page"))) || 1, 1), 10_000),
  };
  const first = await adminFetch<ProductPage>(`/products?${productParams(query)}`);

  return <ProductManager categories={categories} startQuery={{ ...query, page: first.page }} startPage={first} />;
}
