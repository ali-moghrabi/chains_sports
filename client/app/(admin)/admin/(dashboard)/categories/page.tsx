import type { Metadata } from "next";
import { CategoryManager } from "@/components/admin/categories/category-manager";
import { adminFetch } from "@/lib/admin-fetch";
import type { Category } from "@/lib/categories-api";
import { requireAdmin } from "@/lib/require-admin";

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  await requireAdmin();
  const { categories } = await adminFetch<{ categories: Category[] }>("/categories");
  return <CategoryManager initial={categories} />;
}
