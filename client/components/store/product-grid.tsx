import clsx from "clsx";
import type { StoreCard } from "@/lib/store-api";
import { Rise } from "./motion";
import { ProductCard } from "./product-card";

/** Also the grid of the skeleton, so both have the same columns. */
export const GRID =
  "grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 sm:gap-y-12 md:grid-cols-3 xl:grid-cols-4";

type Props = {
  products: StoreCard[];
  /** How many cards are on screen at once when the page opens, so their photos load first. */
  eager?: number;
  /** Four products in a single row from tablets up. */
  row?: boolean;
};

export function ProductGrid({ products, eager = 0, row = false }: Props) {
  return (
    <ul className={clsx(GRID, row && "md:grid-cols-4!")}>
      {products.map((product, i) => (
        <Rise as="li" key={product.slug} order={i % 4} className="min-w-0">
          <ProductCard product={product} eager={i < eager} />
        </Rise>
      ))}
    </ul>
  );
}
