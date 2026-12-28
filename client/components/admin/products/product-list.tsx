"use client";

import clsx from "clsx";
import { ImageOff, Pencil, Star } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { memo } from "react";
import { formatUsd } from "@/lib/money";
import { photoUrl, type ProductRow } from "@/lib/products-api";
import { Checkbox } from "../fields";

type Props = {
  products: ProductRow[];
  categoryNames: ReadonlyMap<string, string>;
  selected: ReadonlyMap<string, string>;
  onSelect: (rows: ProductRow[], on: boolean) => void;
};

/** `memo`: typing in the search bar doesn't draw the rows again until there are new ones. */
export const ProductList = memo(function ProductList({ products, categoryNames, selected, onSelect }: Props) {
  return (
    <ul aria-label="Products" className="border-x border-night-line">
      {products.map((product) => (
        <Row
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

const Row = memo(function Row({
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
  const { id, name, code, photo, priceFrom, priceTo, stock, visible, featured } = product;
  const href = `/admin/products/${id}`;

  return (
    <li
      className={clsx(
        "flex items-center gap-3 border-b border-night-line px-4 transition-colors sm:gap-4",
        selected ? "bg-night-lift shadow-[inset_4px_0_0_0_var(--color-brand)]" : "bg-night-side hover:bg-[#1b1814]",
      )}
    >
      <label className="-m-3 flex cursor-pointer p-3">
        <Checkbox checked={selected} aria-label={`Select ${name}`} onChange={(e) => onSelect([product], e.target.checked)} />
      </label>

      <span className="relative my-3 grid size-14 shrink-0 place-items-center overflow-hidden bg-night text-dust">
        {photo ? <Image src={photoUrl(photo)} alt="" fill sizes="56px" className="object-cover" /> : <ImageOff size={20} aria-hidden />}
      </span>

      <div className="min-w-0 flex-1 py-3 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,9rem)_8.5rem_7rem] md:items-center md:gap-5">
        <div className="min-w-0">
          <Link href={href} prefetch={false} className="line-clamp-2 leading-snug font-semibold wrap-break-word hover:text-brand">
            {name}
          </Link>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-dust">
            {!visible && <span className="font-semibold text-brand">Hidden</span>}
            {featured && (
              <span className="flex items-center gap-1">
                <Star size={13} aria-hidden className="fill-brand text-brand" /> Featured
              </span>
            )}
            {code && <span className="break-all">{code}</span>}
          </p>
        </div>
        <p className="truncate text-sm text-dust max-md:mt-1 md:text-[15px]">{category}</p>
        <p className="text-[15px] font-semibold tabular-nums max-md:mt-1 max-md:mr-3 max-md:inline-block">
          {formatUsd(priceFrom)}
          {priceTo > priceFrom && ` – ${formatUsd(priceTo)}`}
        </p>
        <Stock stock={stock} />
      </div>

      <Link
        href={href}
        prefetch={false}
        aria-label={`Edit ${name}`}
        title="Edit"
        className="-mr-2 grid size-11 shrink-0 place-items-center text-dust transition-colors hover:bg-night-lift hover:text-chalk"
      >
        <Pencil size={18} aria-hidden />
      </Link>
    </li>
  );
});

function Stock({ stock }: { stock: number | null }) {
  const style = "text-sm md:text-[15px] max-md:inline-block";
  if (stock === null) return <p className={clsx(style, "text-dust")}>Not counted</p>;
  if (stock === 0) return <p className={clsx(style, "font-semibold text-flare")}>Sold out</p>;
  return <p className={clsx(style, "tabular-nums", stock <= 5 && "text-brand")}>{stock.toLocaleString("en-US")} in stock</p>;
}
