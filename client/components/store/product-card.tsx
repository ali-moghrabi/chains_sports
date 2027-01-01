"use client";

import clsx from "clsx";
import { Plus } from "lucide-react";
import { motion } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useState, ViewTransition } from "react";
import { addToCart, getOptions, openDrawer } from "@/lib/cart";
import type { StoreCard } from "@/lib/store-api";
import { Photo } from "../photo";
import { loadCartContent, loadQuickAdd } from "./cart/cart-area";
import { Price } from "./price";

/**
 * How wide the photo is drawn, so the browser picks a sharp enough file. A wide photo is cut to
 * a square and drawn about 1.5 times wider than the card, so this asks for more than the card's width.
 * Phones ask for a little less, because their screens are so fine that nobody sees the difference.
 */
const PHOTO_SIZES = "(min-width: 1280px) 36vw, (min-width: 768px) 48vw, 60vw";
const COLORS_SHOWN = 5;
/** The same limit as in the backend's store-products.service.ts. */
const MOST_AT_ONCE = 10;

const TAG = "flex h-7 items-center px-2.5 text-[13px] font-semibold";

export function ProductCard({ product, eager = false }: { product: StoreCard; eager?: boolean }) {
  const { slug, name, category, photos, priceFrom, priceTo, soldAs, colors, sizes, isNew, soldOut } = product;
  // The second photo and the product page only start loading once someone shows interest in the card.
  const [near, setNear] = useState(false);
  const [mouse, setMouse] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [over, setOver] = useState(false);

  // With one color and size at most there is nothing to choose, so it goes straight into the cart.
  const choices = colors.length > 1 || sizes.length > 1;
  const prepare = () => {
    if (!choices) return loadCartContent();
    loadQuickAdd();
    getOptions(slug).catch(() => {});
  };
  const add = () => {
    if (choices) return openDrawer({ choose: product });
    addToCart({
      slug,
      name,
      color: colors[0]?.name ?? null,
      size: sizes[0] ?? null,
      photo: photos[0] ?? null,
      price: priceFrom,
      // The card doesn't know the stock. The cart checks it as it opens.
      available: MOST_AT_ONCE,
      quantity: 1,
    });
    openDrawer("cart");
  };

  return (
    <motion.article
      whileHover={{ y: -8 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 380, damping: 24 }}
      onPointerEnter={(e) => {
        setNear(true);
        if (e.pointerType !== "mouse") return;
        setMouse(true);
        setOver(true);
      }}
      onPointerLeave={() => setOver(false)}
      onFocus={() => setNear(true)}
      className="group/card relative flex h-full flex-col has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-4 has-[a:focus-visible]:outline-ink"
    >
      <div className="relative aspect-square overflow-hidden bg-[#e8e6de]">
        {photos[0] ? (
          <ViewTransition name={`product-${slug}`} share="product-photo" default="none">
            <div className="absolute inset-0">
              <Photo
                src={photos[0]}
                alt=""
                sizes={PHOTO_SIZES}
                quality={85}
                loading={eager ? "eager" : "lazy"}
                fetchPriority={eager ? "high" : "auto"}
                className={clsx("object-cover", soldOut && "opacity-55")}
              />
            </div>
          </ViewTransition>
        ) : (
          <NoPhoto />
        )}
        {mouse && photos[1] && (
          <Image
            src={photos[1]}
            alt=""
            fill
            sizes={PHOTO_SIZES}
            quality={85}
            loading="eager"
            data-on={over && loaded}
            onLoad={() => setLoaded(true)}
            className="pixel-reveal object-cover"
          />
        )}
        <div className="absolute top-0 left-0 flex">
          {soldOut && <span className={clsx(TAG, "bg-ink text-white")}>Sold out</span>}
          {isNew && !soldOut && <span className={clsx(TAG, "bg-brand")}>New</span>}
        </div>
        {!soldOut && (
          <button
            type="button"
            aria-label={`Add ${name} to cart`}
            onPointerEnter={prepare}
            onClick={add}
            className="group/add absolute right-0 bottom-0 z-10 grid size-12 place-items-center bg-brand transition-colors hover:bg-ink hover:text-brand focus-visible:-outline-offset-4 focus-visible:outline-ink"
          >
            <Plus size={22} aria-hidden className="transition-transform duration-300 ease-out-strong group-hover/add:rotate-90" />
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col pt-3 sm:pt-4">
        <p className="truncate text-[13px] text-steel sm:text-sm">{category}</p>
        <h3 className="mt-0.5 leading-snug font-semibold sm:text-lg">
          {/* The link covers the whole card, so a click anywhere opens the product. */}
          <Link
            href={`/product/${slug}`}
            prefetch={near}
            className="line-clamp-2 wrap-break-word decoration-brand decoration-3 underline-offset-4 outline-none group-hover/card:underline after:absolute after:inset-0"
          >
            {name}
          </Link>
        </h3>
        <div className="mt-auto flex items-center justify-between gap-x-3 gap-y-2 pt-2 max-sm:flex-col-reverse max-sm:items-start">
          <p className="text-lg font-bold sm:text-xl">
            <Price from={priceFrom} to={priceTo} soldAs={soldAs} />
          </p>
          {colors.length > 1 ? (
            <p className="flex shrink-0 items-center gap-1">
              <span className="sr-only">Colors: {colors.map((color) => color.name).join(", ")}</span>
              {colors.slice(0, COLORS_SHOWN).map((color) => (
                <span
                  key={color.name}
                  aria-hidden
                  style={{ backgroundColor: color.hex }}
                  className="size-3.5 ring-1 ring-black/25 ring-inset"
                />
              ))}
              {colors.length > COLORS_SHOWN && (
                <span aria-hidden className="text-[13px] text-steel">
                  +{colors.length - COLORS_SHOWN}
                </span>
              )}
            </p>
          ) : (
            sizes.length > 1 && (
              <p className="text-[13px] text-steel max-sm:hidden">
                {sizes[0]} to {sizes.at(-1)}
              </p>
            )
          )}
        </div>
      </div>
    </motion.article>
  );
}

export const NoPhoto = () => (
  <span aria-hidden className="display absolute inset-0 grid place-content-center text-center text-xl text-black/20">
    Chains
    <br />
    Sports
  </span>
);
