"use client";

import { Truck } from "lucide-react";
import type { StoreCategory } from "@/lib/store-api";
import { useNextPath } from "../page-area";
import { CategoryTabs } from "./category-tabs";
import { Pixels } from "./pixels";

/**
 * The title and the category tabs. They stay while the products change and follow the address,
 * so a tapped tab opens at once and only the products below it load.
 */
export function ShopHeader({ categories }: { categories: StoreCategory[] }) {
  const [, , slug] = useNextPath().split("/");
  const open = categories.flatMap((main) => [main, ...main.children]).find((one) => one.slug === slug);

  return (
    <>
      <header className="relative overflow-hidden bg-ink pt-16 text-white">
        <Pixels className="absolute top-16 right-0 h-12 md:h-28 lg:h-44" />
        <div className="relative px-5 pt-14 pb-7 md:pr-56 md:pb-10 md:pl-8 lg:pt-16 lg:pr-80 lg:pb-12">
          <h1 className="display max-w-[14ch] text-[clamp(2.5rem,7vw,6.5rem)] wrap-break-word">{open?.name ?? "Shop"}</h1>
          <p className="mt-5 flex items-center gap-2.5 text-[15px] text-white/85 lg:mt-6">
            <Truck size={20} aria-hidden className="shrink-0 text-brand" /> Delivered to all of Lebanon. Pay cash.
          </p>
        </div>
      </header>
      <CategoryTabs categories={categories} current={open?.slug ?? null} />
    </>
  );
}
