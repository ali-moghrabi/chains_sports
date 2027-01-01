"use client";

import clsx from "clsx";
import { ArrowRight, Banknote, Check, MessageCircle, Ruler, ShoppingBag, Truck } from "lucide-react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { addToCart, openDrawer } from "@/lib/cart";
import type { StoreOptions, StoreVariant } from "@/lib/store-api";
import { askLink } from "@/lib/whatsapp";
import { Panel } from "../panel";
import { PixelButton } from "../pixel-button";
import { Rise } from "./motion";
import { Price } from "./price";
import { Quantity } from "./quantity";
import { useStoreSettings } from "./settings-provider";

const FEW_LEFT = 5;

/** Whether black shows better than white on this color. */
const isLight = (hex: string) => {
  const [red, green, blue] = [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  return red * 0.299 + green * 0.587 + blue * 0.114 > 150;
};

type Props = {
  product: StoreOptions;
  /** On phones, keep the buttons at the bottom of the screen while the real ones are out of view. */
  bar?: boolean;
};

/** Everything a shopper chooses: color, size and how many. */
export function BuyBox({ product, bar = false }: Props) {
  const { slug, name, photos, colors, sizes, variants, soldAs, sizeGuide } = product;
  const [color, setColor] = useState(() => variants.find((variant) => variant.available)?.color ?? null);
  const [size, setSize] = useState(() => (sizes.length === 1 ? sizes[0] : null));
  const [wanted, setWanted] = useState(1);
  const [asked, setAsked] = useState(false);
  const [guide, setGuide] = useState(false);
  const router = useRouter();
  const [origin, setOrigin] = useState("");
  const whatsapp = useStoreSettings()?.whatsapp;
  const [orderInView, setOrderInView] = useState(true);
  // The page and the panel of a product card can both show these choices at the same time.
  const id = useId();
  const order = useRef<HTMLDivElement>(null);
  const sizeField = useRef<HTMLFieldSetElement>(null);

  const soldOut = variants.every((variant) => !variant.available);
  const left = (match: Partial<StoreVariant>) =>
    variants.some((v) => v.available && (!match.color || v.color === match.color) && (!match.size || v.size === match.size));
  const missingSize = !soldOut && sizes.length > 0 && !size;
  const chosen = missingSize ? undefined : variants.find((variant) => variant.color === color && variant.size === size);
  // Without a size yet: the prices of the chosen color.
  const prices = (chosen ? [chosen] : variants.filter((variant) => !color || variant.color === color)).map(({ price }) => price);
  const price = Math.min(...prices);
  const quantity = Math.min(wanted, chosen?.available || 1);

  // The store's own address, for the links in the message. Only the browser knows it.
  useEffect(() => setOrigin(window.location.origin), []);

  useEffect(() => {
    if (!bar || !order.current) return;
    const observer = new IntersectionObserver(([entry]) => setOrderInView(entry.isIntersecting));
    observer.observe(order.current);
    return () => observer.disconnect();
  }, [bar]);

  const pickColor = (next: string) => {
    setColor(next);
    if (size && sizes.length > 1 && !left({ color: next, size })) setSize(null);
  };

  const wish = { slug, name, color, size, price, quantity };

  const askSize = () => {
    setAsked(true);
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    sizeField.current?.scrollIntoView({ block: "center", behavior: still ? "instant" : "smooth" });
    sizeField.current?.querySelector<HTMLInputElement>("input:enabled")?.focus({ preventScroll: true });
  };

  const add = () => {
    if (missingSize) return askSize();
    if (!chosen) return;
    addToCart({ ...wish, photo: photos[0] ?? null, available: chosen.available });
    openDrawer("cart");
  };

  const orderNow = () => {
    if (missingSize) return askSize();
    if (!chosen) return;
    openDrawer(null);
    // In the address, so it survives logging in first and reloading the page.
    const choice = new URLSearchParams({ product: slug, quantity: String(quantity) });
    if (color) choice.set("color", color);
    if (size) choice.set("size", size);
    router.push(`/checkout?${choice}`);
  };
  const ask = { href: askLink(wish, origin, whatsapp ?? ""), target: "_blank", rel: "noopener" };

  return (
    <MotionConfig reducedMotion="user">
      <div className="mt-5 flex items-baseline justify-between gap-4">
        <p aria-live="polite" className="overflow-hidden text-3xl font-bold md:text-4xl">
          <motion.span
            key={`${price}-${prices.length}`}
            className="block"
            initial={{ y: "60%", opacity: 0 }}
            animate={{ y: "0%", opacity: 1 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          >
            <Price from={price} to={Math.max(...prices)} soldAs={soldAs} />
          </motion.span>
        </p>
        {soldOut && <p className="bg-ink px-3 py-1.5 text-sm font-semibold text-white">Sold out</p>}
      </div>

      {colors.length > 0 && (
        <Rise order={1}>
          <fieldset className="mt-8">
            <legend className="text-[15px]">
              <span className="font-semibold">Color</span>
              {color && <span className="text-steel"> {color}</span>}
            </legend>
            <div className="mt-3 flex flex-wrap gap-2.5">
              {colors.map(({ name: label, hex }) => {
                const gone = !left({ color: label });
                return (
                  <label
                    key={label}
                    title={gone ? `${label}, sold out` : label}
                    className={clsx(
                      "relative grid size-12 place-items-center border-2 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink",
                      color === label && !gone ? "border-ink" : "border-transparent",
                      gone ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:border-ink",
                    )}
                  >
                    <input
                      type="radio"
                      name={`${id}color`}
                      disabled={gone}
                      checked={color === label && !gone}
                      onChange={() => pickColor(label)}
                      aria-label={gone ? `${label}, sold out` : label}
                      className="absolute inset-0 cursor-[inherit] opacity-0"
                    />
                    <span
                      aria-hidden
                      style={{ backgroundColor: hex }}
                      className="pointer-events-none grid size-9 place-items-center ring-1 ring-black/20 ring-inset"
                    >
                      {color === label && !gone && <Check size={18} strokeWidth={3} className={isLight(hex) ? "text-ink" : "text-white"} />}
                      {gone && <span className="sold-out size-full" />}
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        </Rise>
      )}

      {sizes.length > 0 && (
        <Rise order={2}>
          <fieldset ref={sizeField} aria-describedby={asked && missingSize ? `${id}size-needed` : undefined} className="mt-7">
            <legend className="float-left text-[15px]">
              <span className="font-semibold">Size</span>
              {size && <span className="text-steel"> {size}</span>}
            </legend>
            {sizeGuide && (
              <button
                type="button"
                onClick={() => setGuide(true)}
                className="float-right -my-2.5 flex h-11 items-center gap-2 text-[15px] font-medium underline decoration-brand decoration-2 underline-offset-4 hover:decoration-ink focus-visible:outline-ink"
              >
                <Ruler size={17} aria-hidden /> Size guide
              </button>
            )}
            <div className="clear-both grid grid-cols-[repeat(auto-fill,minmax(4rem,1fr))] gap-2 pt-3">
              {sizes.map((label) => {
                const gone = !left({ color: color ?? undefined, size: label });
                const on = size === label && !gone;
                return (
                  <label
                    key={label}
                    className={clsx(
                      "relative isolate grid min-h-12 place-items-center border px-2 text-center font-semibold wrap-anywhere transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink",
                      on ? "border-ink text-white" : gone ? "sold-out cursor-not-allowed border-black/15 text-black/45" : "border-black/30 hover:border-ink",
                      asked && missingSize && !gone && "border-signal!",
                      !gone && "cursor-pointer",
                    )}
                  >
                    <input
                      type="radio"
                      name={`${id}size`}
                      disabled={gone}
                      checked={on}
                      onChange={() => setSize(label)}
                      aria-label={gone ? `${label}, sold out` : label}
                      className="absolute inset-0 cursor-[inherit] opacity-0"
                    />
                    {on && (
                      <motion.span
                        layoutId={`${id}size-picked`}
                        transition={{ type: "spring", stiffness: 600, damping: 45 }}
                        className="absolute inset-0 -z-10 bg-ink"
                      />
                    )}
                    {label}
                  </label>
                );
              })}
            </div>
            <p id={`${id}size-needed`} role="alert" className="mt-2 font-medium text-signal empty:hidden">
              {asked && missingSize && "Choose a size first"}
            </p>
          </fieldset>
        </Rise>
      )}

      <div ref={order} className="mt-8 grid gap-3">
        {!soldOut && (
          <div className="flex gap-3">
            <Quantity value={quantity} most={chosen?.available ?? 1} onChange={setWanted} className="h-14" />
            <PixelButton variant="solid" onClick={add} className="h-14! min-w-0 flex-1 gap-2.5 px-3!">
              <ShoppingBag size={20} aria-hidden className="shrink-0" />
              Add to cart
            </PixelButton>
          </div>
        )}
        {(!soldOut || whatsapp) && (
          <PixelButton
            {...(soldOut ? ask : { onClick: orderNow })}
            variant={soldOut ? "solid" : "light"}
            className="h-14! gap-2.5 px-3!"
          >
            {soldOut && <MessageCircle size={20} aria-hidden className="shrink-0" />}
            {soldOut ? "Ask when it’s back" : "Order now"}
            {!soldOut && <ArrowRight size={20} aria-hidden className="shrink-0" />}
          </PixelButton>
        )}
      </div>
      <p role="status" className="mt-3 font-semibold text-signal empty:hidden">
        {!!chosen?.available && chosen.available <= FEW_LEFT && (
          <motion.span key={chosen.available} className="block" initial={{ x: -12, opacity: 0 }} animate={{ x: 0, opacity: 1 }}>
            Only {chosen.available} left
          </motion.span>
        )}
      </p>

      <ul className="mt-6 grid gap-3 border-t border-black/10 pt-6 text-[15px]">
        <li className="flex gap-3">
          <Truck size={20} aria-hidden className="mt-px shrink-0" />
          <span>
            <span className="font-semibold">We deliver to all of Lebanon</span>
            <span className="block text-steel">
              The price depends on the weight and your area. You see it and say yes before we send anything.
            </span>
          </span>
        </li>
        <li className="flex gap-3">
          <Banknote size={20} aria-hidden className="mt-px shrink-0" />
          <span className="font-semibold">Pay cash on delivery</span>
        </li>
      </ul>

      <AnimatePresence>
        {bar && !orderInView && (
          <motion.div
            initial={{ y: "100%" }}
            animate={{ y: "0%" }}
            exit={{ y: "100%" }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-black/10 bg-white px-5 pt-3 md:px-8 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
          >
            <p className="text-xl leading-tight font-bold">
              <Price from={price * quantity} to={Math.max(...prices) * quantity} soldAs="" />
            </p>
            {soldOut ? (
              whatsapp && (
                <PixelButton {...ask} variant="solid" className="gap-2 px-5!">
                  <MessageCircle size={18} aria-hidden className="shrink-0" /> Ask when it’s back
                </PixelButton>
              )
            ) : (
              <PixelButton variant="solid" onClick={add} className="shrink-0 px-6!">
                {missingSize ? "Choose a size" : "Add to cart"}
              </PixelButton>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <Panel open={guide} onClose={() => setGuide(false)} side="right" title="Size guide" className="overflow-y-auto p-5 md:p-7">
        <p className="mt-6 leading-relaxed wrap-anywhere whitespace-pre-line">{sizeGuide}</p>
      </Panel>
    </MotionConfig>
  );
}
