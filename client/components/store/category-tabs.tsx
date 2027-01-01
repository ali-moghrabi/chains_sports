"use client";

import clsx from "clsx";
import Link from "next/link";
import { useEffect, useRef } from "react";
import type { StoreCategory } from "@/lib/store-api";

const ROW = "flex overflow-x-auto px-5 [scrollbar-width:none] md:px-8";

/** Main categories as tabs on the black band, and the open one's subcategories below them. */
export function CategoryTabs({ categories, current }: { categories: StoreCategory[]; current: string | null }) {
  const main = categories.find(({ slug, children }) => slug === current || children.some((child) => child.slug === current));

  return (
    <nav aria-label="Categories">
      <Row className={clsx(ROW, "bg-ink")} current={current}>
        {[{ name: "All", slug: "" }, ...categories].map(({ name, slug }) => {
          const open = slug === (main?.slug ?? "");
          return (
            <Link
              key={slug}
              href={slug ? `/shop/${slug}` : "/shop"}
              // Whole pages ahead of time. They are small and already made, so most tabs open at once.
              prefetch
              aria-current={slug === (current ?? "") ? "page" : undefined}
              data-open={open}
              className={clsx(
                "flex h-13 shrink-0 items-center px-5 font-semibold whitespace-nowrap transition-colors focus-visible:-outline-offset-4",
                open ? "bg-chalk text-ink focus-visible:outline-ink" : "text-white hover:bg-brand hover:text-ink",
              )}
            >
              {name}
            </Link>
          );
        })}
      </Row>
      {main && main.children.length > 0 && (
        <Row className={clsx(ROW, "gap-2 pt-5")} current={current}>
          {[{ name: `All ${main.name}`, slug: main.slug }, ...main.children].map(({ name, slug }) => {
            const open = slug === current;
            return (
              <Link
                key={slug}
                href={`/shop/${slug}`}
                aria-current={open ? "page" : undefined}
                data-open={open}
                className={clsx(
                  "flex h-11 shrink-0 items-center border px-4 text-[15px] font-medium whitespace-nowrap transition-colors focus-visible:-outline-offset-4 focus-visible:outline-ink",
                  open ? "border-ink bg-ink text-white focus-visible:outline-white" : "border-black/20 hover:border-ink",
                )}
              >
                {name}
              </Link>
            );
          })}
        </Row>
      )}
    </nav>
  );
}

/** Scrolls sideways when it doesn't fit, and starts with the open tab in view. */
function Row({ current, ...props }: { current: string | null } & React.ComponentProps<"div">) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = ref.current;
    const open = row?.querySelector<HTMLElement>('[data-open="true"]');
    if (row && open) row.scrollLeft = open.offsetLeft - (row.clientWidth - open.offsetWidth) / 2;
  }, [current]);
  return <div ref={ref} {...props} />;
}
