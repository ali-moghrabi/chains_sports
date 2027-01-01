"use client";

import clsx from "clsx";
import { EyeOff, ImageOff, Pencil, Star } from "lucide-react";
import Link from "next/link";
import { memo, useState } from "react";
import { formatUsd } from "@/lib/money";
import type { ProductRow } from "@/lib/products-api";
import { Photo } from "../../photo";
import { Checkbox } from "../fields";
import { LIST_GRID } from "./list-grid";
import { Swatch } from "./option-pickers";

/**
 * How wide the photo is drawn, so the browser picks a sharp enough file. A card is about 300px wide,
 * but a wide photo is cut to a square: it is drawn wider than the card, and its sides are hidden.
 * Asking for the card's own width would load a file too small for that and stretch it.
 */
const PHOTO_SIZES = "(min-width: 640px) 560px, 85vw";
const COLORS_SHOWN = 5;

type Props = {
  products: ProductRow[];
  categoryNames: ReadonlyMap<string, string>;
  selected: ReadonlyMap<string, string>;
  onSelect: (rows: ProductRow[], on: boolean) => void;
};

/** `memo`: typing in the search bar doesn't draw the cards again until there are new ones. */
export const ProductList = memo(function ProductList({ products, categoryNames, selected, onSelect }: Props) {
  return (
    <ul aria-label="Products" className={LIST_GRID}>
      {products.map((product) => (
        <Card
          key={product.id}
          product={product}
          category={categoryNames.get(product.category) ?? "No category"}
          selected={selected.has(product.id)}
          onSelect={onSelect}
        />
      ))}
    </ul>
  );
});

const Card = memo(function Card({
  product,
  category,
  selected,
  onSelect,
}: {
  product: ProductRow;
  category: string;
  selected: boolean;
  onSelect: Props["onSelect"];
}) {
  const { id, name, code, photo, priceFrom, priceTo, stock, sizes, colors, visible, featured } = product;
  // The form's loading screen is fetched once the pointer is here, not for every card at once.
  const [near, setNear] = useState(false);

  return (
    <li
      onPointerEnter={() => setNear(true)}
      onFocus={() => setNear(true)}
      className={clsx(
        "group/card relative flex flex-col border bg-night-side transition-[border-color,box-shadow]",
        "has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-offset-3 has-[a:focus-visible]:outline-brand",
        selected ? "border-brand shadow-[0_0_0_1px_var(--color-brand)]" : "border-night-line hover:border-[#7a7263]",
      )}
    >
      <div className="relative aspect-square overflow-hidden bg-night-lift">
        {photo ? (
          <Photo
            src={photo}
            alt=""
            sizes={PHOTO_SIZES}
            quality={85}
            className={clsx(
              "object-cover transition-[scale,opacity] duration-500 ease-out-strong motion-safe:group-hover/card:scale-105",
              !visible && "opacity-45",
            )}
          />
        ) : (
          <span className="absolute inset-0 grid place-content-center justify-items-center gap-2 text-sm text-dust">
            <ImageOff size={28} aria-hidden /> No photo
          </span>
        )}
        <div className="absolute bottom-0 left-0 flex flex-col items-start">
          {featured && (
            <span className="flex h-7 items-center gap-1.5 bg-brand px-2.5 text-sm font-semibold text-ink">
              <Star size={13} aria-hidden className="fill-ink" /> Featured
            </span>
          )}
          {!visible && (
            <span className="flex h-7 items-center gap-1.5 bg-chalk px-2.5 text-sm font-semibold text-ink">
              <EyeOff size={14} aria-hidden /> Hidden
            </span>
          )}
        </div>
        <span
          aria-hidden
          className="absolute right-0 bottom-0 grid size-11 translate-y-full place-items-center bg-brand text-ink transition-[translate] duration-300 ease-out-strong group-hover/card:translate-y-0 group-has-[a:focus-visible]/card:translate-y-0 max-lg:hidden"
        >
          <Pencil size={18} />
        </span>
      </div>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="flex justify-between gap-3 text-sm text-dust">
          <span className="truncate">{category}</span>
          {code && <span className="max-w-1/2 truncate max-sm:hidden">{code}</span>}
        </p>
        <h2 className="mt-1 leading-snug font-semibold sm:text-lg">
          {/* The link covers the whole card, so a click anywhere opens the product. */}
          <Link
            href={`/admin/products/${id}`}
            prefetch={near ? null : false}
            title={name}
            className="line-clamp-2 wrap-break-word outline-none after:absolute after:inset-0"
          >
            <span className="sr-only">Edit </span>
            {name}
          </Link>
        </h2>

        {(colors.length > 0 || sizes.length > 0) && (
          <p className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm text-dust">
            {colors.length > 0 && (
              <span className="flex items-center gap-1.5">
                <span className="sr-only">Colors: {colors.map((color) => color.name).join(", ")}</span>
                {colors.slice(0, COLORS_SHOWN).map((color) => (
                  <Swatch key={color.name} hex={color.hex} />
                ))}
                {colors.length > COLORS_SHOWN && <span aria-hidden>+{colors.length - COLORS_SHOWN}</span>}
              </span>
            )}
            {sizes.length > 0 && (
              <span className="truncate">{sizes.length > 1 ? `${sizes[0]} to ${sizes.at(-1)}` : `Size ${sizes[0]}`}</span>
            )}
          </p>
        )}

        <div className="mt-auto flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 pt-4">
          <p className="text-lg font-bold tabular-nums sm:text-xl">
            {priceTo > priceFrom && <span className="text-sm font-medium text-dust">from </span>}
            {formatUsd(priceFrom)}
          </p>
          <Stock stock={stock} />
        </div>
      </div>

      {/* Above the link, with a target larger than the box it draws. */}
      <label className="absolute top-0 left-0 z-10 cursor-pointer p-2">
        <span
          className={clsx("grid size-9 place-items-center transition-colors", selected ? "bg-brand" : "bg-night/80 hover:bg-night")}
        >
          <Checkbox
            checked={selected}
            aria-label={`Select ${name}`}
            onChange={(e) => onSelect([product], e.target.checked)}
            className={clsx(selected && "border-ink!")}
          />
        </span>
      </label>
    </li>
  );
});

function Stock({ stock }: { stock: number | null }) {
  if (stock === null) return <p className="text-sm text-dust">Stock not counted</p>;
  if (stock === 0) return <p className="text-sm font-semibold text-flare">Sold out</p>;
  if (stock <= 5) return <p className="text-sm font-semibold text-brand">Only {stock} left</p>;
  return <p className="text-sm text-dust tabular-nums">{stock.toLocaleString("en-US")} in stock</p>;
}
