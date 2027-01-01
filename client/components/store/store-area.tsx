"use client";

import { PageArea } from "../page-area";
import {
  CheckoutSkeleton,
  OrderSkeleton,
  OrdersSkeleton,
  ProductGridSkeleton,
  ProductSkeleton,
  ShopHeaderSkeleton,
} from "./skeletons";

const inShop = (path: string) => /^\/shop(\/|$)/.test(path);

export const ShopProductsSkeleton = () => (
  <div className="pt-11">
    <ProductGridSkeleton />
  </div>
);

/** Around every store page. */
export const StoreArea = ({ children }: { children: React.ReactNode }) => (
  <PageArea
    skeleton={(path, current) => {
      if (path.startsWith("/product/")) return <ProductSkeleton />;
      if (path === "/checkout") return <CheckoutSkeleton />;
      if (path === "/orders") return <OrdersSkeleton />;
      if (path.startsWith("/orders/")) return <OrderSkeleton />;
      // Inside the shop only the products change. ShopArea does that.
      if (!inShop(path) || inShop(current)) return null;
      return (
        <>
          <ShopHeaderSkeleton />
          <div className="px-5 pt-6 md:px-8 md:pt-7">
            <ShopProductsSkeleton />
          </div>
        </>
      );
    }}
  >
    {children}
  </PageArea>
);

/** Around the products of the shop page, below the title and tabs. */
export const ShopArea = ({ children }: { children: React.ReactNode }) => (
  <PageArea skeleton={(path) => inShop(path) && <ShopProductsSkeleton />}>{children}</PageArea>
);
