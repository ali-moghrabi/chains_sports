"use client";

import { PageArea } from "../page-area";
import {
  CategoriesSkeleton,
  CurrencySkeleton,
  OrderSkeleton,
  OrdersSkeleton,
  ProductFormSkeleton,
  ProductsSkeleton,
  SettingsSkeleton,
} from "./skeletons";

/** Around every dashboard page. Add the skeleton of each new page here and in its loading.tsx. */
export const AdminArea = ({ children }: { children: React.ReactNode }) => (
  <PageArea
    skeleton={(path) => {
      if (path === "/admin/products") return <ProductsSkeleton />;
      if (path === "/admin/products/new") return <ProductFormSkeleton title="Add product" />;
      if (path.startsWith("/admin/products/")) return <ProductFormSkeleton title="Edit product" />;
      if (path === "/admin/categories") return <CategoriesSkeleton />;
      if (path === "/admin/orders") return <OrdersSkeleton />;
      if (path.startsWith("/admin/orders/")) return <OrderSkeleton />;
      if (path === "/admin/currency") return <CurrencySkeleton />;
      if (path === "/admin/settings") return <SettingsSkeleton />;
      return null;
    }}
  >
    {children}
  </PageArea>
);
