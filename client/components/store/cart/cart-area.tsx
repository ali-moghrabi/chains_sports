"use client";

import { usePathname } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { checkCart, openDrawer, useDrawer } from "@/lib/cart";
import type { StoreCard } from "@/lib/store-api";
import { Panel } from "../../panel";
import { preloadable } from "../../preloadable";
import { Skeleton } from "../../skeleton";
import { CartSkeleton, ChoicesSkeleton } from "../skeletons";

/** The insides of the panels are files of their own, which pages don't wait for. */
const [CartContent, loadCartContent] = preloadable(() => import("./cart-content"));
const [QuickAdd, loadQuickAdd] = preloadable(() => import("./quick-add"));
export { loadCartContent, loadQuickAdd };

const close = () => openDrawer(null);

/** The panels that open from the bag in the navbar and the + on product cards. */
export function CartArea() {
  const drawer = useDrawer();
  const pathname = usePathname();
  const cartOpen = drawer === "cart";
  // What was opened stays until its panel has slid away.
  const [cartSeen, setCartSeen] = useState(false);
  const [card, setCard] = useState<StoreCard | null>(null);
  if (cartOpen && !cartSeen) setCartSeen(true);
  const choosing = drawer && drawer !== "cart" ? drawer.choose : null;
  if (choosing && choosing !== card) setCard(choosing);

  useEffect(() => {
    if (cartOpen) checkCart();
  }, [cartOpen]);

  // Another page, also with the back button. And once the page is quiet, they get ready to open at once.
  useEffect(close, [pathname]);
  useEffect(() => {
    const timer = setTimeout(() => {
      loadCartContent();
      loadQuickAdd();
    }, 3000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      <Panel open={cartOpen} onClose={close} side="right" title="Cart" className="p-5 md:p-7">
        {cartSeen && (
          <Suspense fallback={<CartSkeleton />}>
            <CartContent onClose={close} />
          </Suspense>
        )}
      </Panel>
      <Panel
        open={!!choosing}
        onClose={close}
        side="right"
        title="Choose yours"
        className="overflow-y-auto p-5 md:p-7"
      >
        {card && (
          <Suspense
            fallback={
              <Skeleton label="Loading choices">
                <ChoicesSkeleton />
              </Skeleton>
            }
          >
            <QuickAdd key={card.slug} card={card} open={choosing === card} />
          </Suspense>
        )}
      </Panel>
    </>
  );
}
