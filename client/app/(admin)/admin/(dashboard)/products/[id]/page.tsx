import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductForm } from "@/components/admin/products/product-form";
import { adminFetch } from "@/lib/admin-fetch";
import type { Category } from "@/lib/categories-api";
import type { Product } from "@/lib/products-api";
import { requireAdmin } from "@/lib/require-admin";

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f]{24}$/.test(id)) notFound();
  const [found, { categories }] = await Promise.all([
    adminFetch<{ product: Product }>(`/products/${id}`, { missing: "null" }),
    adminFetch<{ categories: Category[] }>("/categories"),
  ]);
  if (!found) notFound();
  return <ProductForm key={id} product={found.product} categories={categories} />;
}
