"use client";

import { ArrowRight, ShoppingBag, Trash2, Truck } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { memo, useCallback, useRef } from "react";
import { type CartLine, countItems, lineId, removeLine, setQuantity, subtotal, useCart } from "@/lib/cart";
import { MOST_LINES } from "@/lib/cart-limit";
import { formatUsd } from "@/lib/money";
import { PixelButton } from "../../pixel-button";
import { Money } from "../price";
import { Quantity } from "../quantity";
import { CLOSED, useStoreSettings } from "../settings-provider";

/** The inside of the cart panel. Only ever drawn in the browser, after the cart was opened. */
export default function CartContent({ onClose }: { onClose: () => void }) {
  const lines = useCart();
  const list = useRef<HTMLUListElement>(null);
  const count = countItems(lines);
  const settings = useStoreSettings();
  const missing = Math.max(0, (settings?.minOrder ?? 0) - subtotal(lines));

  // The button that was pressed is gone, so the keyboard continues from the list.
  const remove = useCallback((id: string) => {
    removeLine(id);
    list.current?.focus();
  }, []);

  if (!lines.length) {
    return (
      <div className="grid flex-1 place-content-center justify-items-center gap-2 text-center">
        <ShoppingBag size={40} strokeWidth={1.4} aria-hidden />
        <p className="mt-2 text-lg font-bold">Your cart is empty</p>
        <button type="button" onClick={onClose} className="mt-4 h-12 bg-brand px-8 font-semibold focus-visible:outline-ink">
          Continue shopping
        </button>
      </div>
    );
  }

  return (
    <>
      <ul
        ref={list}
        tabIndex={-1}
        aria-label="Products in your cart"
        className="-mx-5 min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 outline-none md:-mx-7 md:px-7"
      >
        <AnimatePresence initial={false}>
          {lines.map((line) => (
            <Line key={lineId(line)} line={line} onRemove={remove} onClose={onClose} />
          ))}
        </AnimatePresence>
      </ul>

      <div className="border-t border-black/15 pt-4">
        {lines.length >= MOST_LINES && <p className="mb-3 text-[15px] font-medium text-signal">Your cart is full. Order these first.</p>}
        <dl className="grid grid-cols-[1fr_auto] items-baseline gap-y-1.5">
          <dt className="font-semibold">
            Subtotal <span className="font-normal text-steel">({count === 1 ? "1 item" : `${count} items`})</span>
          </dt>
          <dd className="text-right text-2xl font-bold">
            <Money cents={subtotal(lines)} />
          </dd>
          <dt className="text-[15px] text-steel">Delivery</dt>
          <dd className="text-right text-[15px] text-steel">Priced after you order</dd>
        </dl>
        {settings?.ordersOpen === false ? (
          <p className="mt-4 bg-brand p-4 font-medium wrap-anywhere">{settings.closedMessage || CLOSED}</p>
        ) : count > 0 && missing > 0 ? (
          <p className="mt-4 bg-brand p-4 font-medium">
            Add {formatUsd(missing)} more. The smallest order is {formatUsd(settings?.minOrder ?? 0)}.
          </p>
        ) : count > 0 ? (
          <PixelButton
            variant="solid"
            href="/checkout"
            // Guests are sent to log in from there. A prefetched answer would still say so after they did.
            prefetch={false}
            onClick={onClose}
            className="mt-4 h-14! w-full gap-2.5 px-3!"
          >
            Checkout <ArrowRight size={20} aria-hidden className="shrink-0" />
          </PixelButton>
        ) : (
          <p className="mt-4 bg-black/5 p-4 text-center font-medium">Nothing in your cart can be ordered now.</p>
        )}
        <p className="mt-3 flex items-center justify-center gap-2 text-sm text-steel">
          <Truck size={16} aria-hidden /> We deliver to all of Lebanon. Pay cash.
        </p>
      </div>
    </>
  );
}

type LineProps = { line: CartLine; onRemove: (id: string) => void; onClose: () => void };

/** Kept as it is while another line changes. */
const Line = memo(function Line({ line, onRemove, onClose }: LineProps) {
  const { slug, name, color, size, photo, price, oldPrice, available, quantity } = line;
  const id = lineId(line);
  const choice = [color, size && `Size ${size}`].filter(Boolean).join(", ");
  const about = choice ? `${name}, ${choice}` : name;

  return (
    <motion.li
      initial={{ opacity: 0, x: 40 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
      className="overflow-hidden border-b border-black/10 last:border-0"
    >
      <div className="flex gap-4 py-5">
        <div className="relative grid size-24 shrink-0 place-items-center bg-[#e8e6de] text-black/25">
          {photo ? (
            <Image src={photo} alt="" fill sizes="192px" className={available ? "object-cover" : "object-cover opacity-55"} />
          ) : (
            <ShoppingBag size={28} aria-hidden />
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col">
          <Link
            href={`/product/${slug}`}
            onClick={onClose}
            className="line-clamp-2 leading-snug font-semibold wrap-break-word decoration-brand decoration-2 underline-offset-4 hover:underline focus-visible:-outline-offset-2 focus-visible:outline-ink"
          >
            {name}
          </Link>
          {choice && <p className="mt-1 text-sm wrap-break-word text-steel">{choice}</p>}
          {!available && <p className="mt-1 text-sm font-semibold text-signal">Not available now, so not in your order</p>}
          {available > 0 && oldPrice && (
            <p className="mt-1 text-sm font-medium text-signal">
              Price changed from {formatUsd(oldPrice)} to {formatUsd(price)}
            </p>
          )}
          {available > 0 && quantity >= available && (
            <p className="mt-1 text-sm text-steel">{available < 10 ? `Only ${available} left` : "10 is the most per order"}</p>
          )}
          <div className="mt-auto flex flex-wrap items-center gap-y-2 pt-3">
            {available > 0 && (
              <Quantity value={quantity} most={available} onChange={(next) => setQuantity(id, next)} of={about} className="h-11" />
            )}
            <button
              type="button"
              aria-label={`Remove ${about}`}
              onClick={() => onRemove(id)}
              className="grid size-11 place-items-center text-steel transition-colors hover:text-signal focus-visible:-outline-offset-4 focus-visible:outline-ink"
            >
              <Trash2 size={18} />
            </button>
            {available > 0 && <Money cents={price * quantity} className="ml-auto text-right font-bold" />}
          </div>
        </div>
      </div>
    </motion.li>
  );
});
