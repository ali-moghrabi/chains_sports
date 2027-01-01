"use client";

import clsx from "clsx";
import { Plus, Search, Trash2, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useMemo, useRef, useState } from "react";
import type { Category } from "@/lib/categories-api";
import { MAX_DELETE, type ProductPage, type ProductQuery, type ProductRow } from "@/lib/products-api";
import { Panel } from "../../panel";
import { Bone } from "../../skeleton";
import { useSkeleton } from "../../use-skeleton";
import { Checkbox, LINE_BUTTON, YELLOW_BUTTON } from "../fields";
import { Select } from "../select";
import { ProductListSkeleton } from "../skeletons";
import { useToast } from "../toast";
import { CategoryOptions } from "./category-options";
import { DeleteProducts } from "./delete-products";
import { ProductList } from "./product-list";
import { useProducts } from "./use-products";

type Props = { categories: Category[]; startQuery: ProductQuery; startPage: ProductPage };

export function ProductManager({ categories, startQuery, startPage }: Props) {
  const [query, setQuery] = useState(startQuery);
  const { result, waiting, failed, reload } = useProducts(query, startPage);
  const loading = useSkeleton(waiting);
  // By id, and kept while searching or changing page, so products from several searches can go together.
  const [selected, setSelected] = useState<ReadonlyMap<string, string>>(new Map());
  const [removal, setRemoval] = useState({ open: false, key: 0 });
  const search = useRef<HTMLInputElement>(null);
  const toast = useToast();

  const { products, total, page, pages } = result;
  const filtered = !!(query.search.trim() || query.category);
  const categoryNames = useMemo(() => new Map(categories.map(({ id, name }) => [id, name])), [categories]);

  const select = useCallback(
    (rows: ProductRow[], on: boolean) =>
      setSelected((current) => {
        const next = new Map(current);
        for (const { id, name } of rows) {
          if (on) next.set(id, name);
          else next.delete(id);
        }
        return next;
      }),
    [],
  );
  const selectedHere = products.filter(({ id }) => selected.has(id)).length;
  const allHere = selectedHere > 0 && selectedHere === products.length;

  const goTo = (next: number) => {
    setQuery((current) => ({ ...current, page: next }));
    window.scrollTo({ top: 0 });
  };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="display text-3xl md:text-4xl">Products</h1>
        <Link href="/admin/products/new" className={YELLOW_BUTTON}>
          <Plus size={20} aria-hidden /> Add product
        </Link>
      </div>

      <div className="mt-8 grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,17rem)]">
        <div className="relative">
          <Search size={20} aria-hidden className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-dust" />
          <input
            ref={search}
            type="search"
            aria-label="Search products"
            placeholder="Search by name, code, color or category"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="search"
            maxLength={100}
            value={query.search}
            onChange={(e) => setQuery((current) => ({ ...current, search: e.target.value, page: 1 }))}
            className="h-13 w-full appearance-none border border-[#7a7263] bg-night pr-12 pl-12 text-base text-ellipsis outline-none transition-[box-shadow,border-color] placeholder:text-dust focus:border-brand focus:shadow-[0_4px_0_0_var(--color-brand)] [&::-webkit-search-cancel-button]:hidden"
          />
          {query.search && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                setQuery((current) => ({ ...current, search: "", page: 1 }));
                search.current?.focus();
              }}
              className="absolute top-1 right-1 grid size-11 place-items-center text-dust hover:text-chalk focus-visible:outline-offset-[-3px]"
            >
              <X size={18} aria-hidden />
            </button>
          )}
        </div>
        <Select
          aria-label="Category"
          value={query.category}
          onChange={(e) => setQuery((current) => ({ ...current, category: e.target.value, page: 1 }))}
        >
          <option value="">All categories</option>
          <CategoryOptions categories={categories} />
        </Select>
      </div>

      {/* Counts the products, and turns into the delete bar once something is ticked. */}
      <div
        className={clsx(
          "sticky top-16 z-20 mt-6 flex min-h-14 items-center gap-3 border px-4 transition-colors lg:top-0",
          selected.size ? "border-brand bg-brand text-ink" : "border-night-line bg-night-side text-dust",
        )}
      >
        {products.length > 0 && !loading && (
          <label className="-m-3 flex cursor-pointer p-3">
            <Checkbox
              aria-label="Select all products on this page"
              mixed={selectedHere > 0 && !allHere}
              checked={allHere}
              onChange={() => select(products, !allHere)}
              className={clsx(selected.size > 0 && "border-ink! focus-visible:outline-ink")}
            />
          </label>
        )}
        <p role="status" className={clsx("mr-auto text-[15px]", selected.size > 0 && "font-semibold")}>
          {selected.size
            ? `${selected.size} selected${selected.size > selectedHere ? `, ${selected.size - selectedHere} not on this page` : ""}`
            : loading
              ? <Bone className="h-4 w-24" />
              : `${total.toLocaleString("en-US")} ${total === 1 ? "product" : "products"}`}
        </p>
        {selected.size > 0 && (
          <>
            <button
              type="button"
              onClick={() => setSelected(new Map())}
              className="h-10 px-3 text-[15px] font-semibold underline-offset-4 hover:underline focus-visible:outline-offset-[-2px] focus-visible:outline-ink"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() =>
                selected.size > MAX_DELETE
                  ? toast.error("Too many at once", `Delete up to ${MAX_DELETE} products at a time.`)
                  : setRemoval(({ key }) => ({ open: true, key: key + 1 }))
              }
              className="flex h-10 items-center gap-2 bg-signal px-4 text-[15px] font-semibold text-white transition-colors hover:bg-[#a81f16] focus-visible:outline-ink"
            >
              <Trash2 size={18} aria-hidden /> Delete
            </button>
          </>
        )}
      </div>

      {loading ? (
        <div className="mt-4">
          {/* As many cards as before, so the page keeps its height. */}
          <ProductListSkeleton count={Math.min(products.length || 5, 15)} />
        </div>
      ) : products.length ? (
        <div className="mt-4">
          <ProductList products={products} categoryNames={categoryNames} selected={selected} onSelect={select} />
        </div>
      ) : (
        <div className="border border-t-0 border-night-line px-6 py-16 text-center">
          <p className="text-lg font-semibold">{filtered ? "No products match" : "No products yet"}</p>
          <p className="mx-auto mt-2 max-w-sm text-dust">
            {filtered ? "Try fewer letters, or look in all categories." : "The products you add show up here, newest first."}
          </p>
          {filtered && (
            <button
              type="button"
              onClick={() => setQuery({ search: "", category: "", page: 1 })}
              className={clsx(LINE_BUTTON, "mx-auto mt-6")}
            >
              Show all products
            </button>
          )}
        </div>
      )}

      {failed && (
        <button type="button" onClick={reload} className={clsx(LINE_BUTTON, "mt-6")}>
          Try loading again
        </button>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-4">
          <button type="button" disabled={page <= 1} onClick={() => goTo(page - 1)} className={clsx(LINE_BUTTON, "disabled:opacity-40")}>
            Previous
          </button>
          <p className="text-[15px] text-dust">
            Page {page} of {pages}
          </p>
          <button type="button" disabled={page >= pages} onClick={() => goTo(page + 1)} className={clsx(LINE_BUTTON, "disabled:opacity-40")}>
            Next
          </button>
        </nav>
      )}

      <Panel
        open={removal.open}
        onClose={() => setRemoval((current) => ({ ...current, open: false }))}
        side="center"
        title={selected.size === 1 ? "Delete product" : "Delete products"}
        dark
        className="p-5 md:p-7"
      >
        <DeleteProducts
          key={removal.key}
          products={selected}
          onClose={() => setRemoval((current) => ({ ...current, open: false }))}
          onDeleted={() => {
            setSelected(new Map());
            reload();
          }}
        />
      </Panel>
    </div>
  );
}
