"use client";

import { ShoppingBag } from "lucide-react";
import { motion } from "motion/react";
import { checkCart, countItems, openDrawer, useCart } from "@/lib/cart";
import { loadCartContent } from "./cart-area";

/** The bag in the navbar. On its own, so the rest of the navbar isn't drawn again when the cart changes. */
export function CartButton({ className }: { className: string }) {
  const count = countItems(useCart());
  // The cart and today's prices are usually there before the finger or mouse button comes up.
  const prepare = () => {
    loadCartContent();
    checkCart();
  };
  return (
    <button
      type="button"
      aria-label={count ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : "Cart, empty"}
      onPointerEnter={prepare}
      onFocus={prepare}
      onClick={() => openDrawer("cart")}
      className={className}
    >
      <ShoppingBag size={22} />
      {count > 0 && (
        <motion.span
          key={count}
          initial={{ scale: 0.4 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 600, damping: 18 }}
          className="absolute top-1 right-1 grid h-[18px] min-w-[18px] place-items-center rounded-full bg-brand px-1 text-[11px] font-bold text-ink"
        >
          {count > 99 ? "99+" : count}
        </motion.span>
      )}
    </button>
  );
}
