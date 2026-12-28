import type { Metadata } from "next";
import { ProductForm } from "@/components/admin/products/product-form";
import { adminFetch } from "@/lib/admin-fetch";
import type { Category } from "@/lib/categories-api";
import { requireAdmin } from "@/lib/require-admin";

export const metadata: Metadata = { title: "Add product" };

export default async function NewProductPage() {
  await requireAdmin();
  const { categories } = await adminFetch<{ categories: Category[] }>("/categories");
  return <ProductForm categories={categories} />;
}
