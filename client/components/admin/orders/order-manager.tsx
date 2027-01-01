"use client";

import clsx from "clsx";
import { Search, ShoppingBag, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { errorText } from "@/lib/api";
import { adminOrdersApi, formatDateTime, type OrderPage, type OrderRow, type OrderStatus } from "@/lib/orders-api";
import { useFresh } from "@/lib/use-fresh";
import { Photo } from "../../photo";
import { Money } from "../../store/price";
import { useSkeleton } from "../../use-skeleton";
import { LINE_BUTTON } from "../fields";
import { OrderListSkeleton } from "../skeletons";
import { useToast } from "../toast";
import { STATUS_LABELS, StatusTag } from "./status";

export type OrderQuery = { status: OrderStatus | ""; search: string; page: number };

const TABS: { status: OrderQuery["status"]; label: string }[] = [
  ...(["pending", "quoted", "confirmed", "delivered", "cancelled"] as const).map((status) => ({ status, label: STATUS_LABELS[status] })),
  { status: "", label: "All" },
];
const EMPTY: Record<OrderQuery["status"], string> = {
  pending: "No order needs a delivery price",
  quoted: "No customer has to answer",
  confirmed: "No confirmed orders to send",
  delivered: "Nothing delivered yet",
  cancelled: "No cancelled orders",
  "": "No orders yet",
};
const TYPING_PAUSE = 300;
/** New orders show up by themselves this often. */
const LOOK_EVERY = 20_000;

const paramsOf = ({ status, search, page }: OrderQuery) => {
  const params = new URLSearchParams();
  // Always there: without it the page opens on the orders that need a price.
  params.set("status", status || "all");
  if (search.trim()) params.set("search", search.trim());
  if (page > 1) params.set("page", String(page));
  return params;
};

export function OrderManager({ startQuery, startPage }: { startQuery: OrderQuery; startPage: OrderPage }) {
  const [query, setQuery] = useState(startQuery);
  const [shown, setShown] = useState({ params: paramsOf(startQuery).toString(), result: startPage });
  const [failed, setFailed] = useState(false);
  const request = useRef<AbortController>(null);
  const lastSearch = useRef(startQuery.search);
  const toast = useToast();
  const params = paramsOf(query).toString();
  const loading = useSkeleton(shown.params !== params && !failed);

  const load = useCallback(async (wanted: string, quiet: boolean) => {
    request.current?.abort();
    const mine = (request.current = new AbortController());
    const asked = new URLSearchParams(wanted);
    if (asked.get("status") === "all") asked.delete("status");
    try {
      const result = await adminOrdersApi.list(asked.toString(), mine.signal);
      setShown({ params: wanted, result });
      setFailed(false);
    } catch (error) {
      // A quiet look in the background tries again by itself.
      if (mine.signal.aborted || quiet) return;
      setFailed(true);
      toast.error("Orders not loaded", errorText(error));
    }
  }, [toast]);

  const started = useRef(params);
  useEffect(() => {
    if (started.current === params) return;
    started.current = params;
    const typing = lastSearch.current !== query.search;
    lastSearch.current = query.search;
    const timer = setTimeout(
      () => {
        window.history.replaceState(null, "", `/admin/orders?${params}`);
        void load(params, false);
      },
      typing && query.search ? TYPING_PAUSE : 0,
    );
    return () => {
      clearTimeout(timer);
      request.current?.abort();
    };
  }, [params, query.search, load]);
  useFresh(() => void (shown.params === params && load(params, true)), LOOK_EVERY);

  const { orders, waiting, page, pages } = shown.result;
  const change = (next: Partial<OrderQuery>) => setQuery((current) => ({ ...current, page: 1, ...next }));

  return (
    <div>
      <h1 className="display text-3xl md:text-4xl">Orders</h1>

      <div className="relative mt-8 max-w-xl">
        <Search size={20} aria-hidden className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-dust" />
        <input
          type="search"
          aria-label="Search orders"
          placeholder="Order number or phone number"
          autoComplete="off"
          spellCheck={false}
          maxLength={30}
          value={query.search}
          // A search looks through every order, whatever tab was open.
          onChange={(e) => change({ search: e.target.value, ...(e.target.value && { status: "" }) })}
          className="h-13 w-full appearance-none border border-[#7a7263] bg-night px-12 text-base outline-none transition-[box-shadow,border-color] placeholder:text-dust focus:border-brand focus:shadow-[0_4px_0_0_var(--color-brand)] [&::-webkit-search-cancel-button]:hidden"
        />
        {query.search && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={() => change({ search: "" })}
            className="absolute top-1 right-1 grid size-11 place-items-center text-dust hover:text-chalk focus-visible:outline-offset-[-3px]"
          >
            <X size={18} aria-hidden />
          </button>
        )}
      </div>

      <div role="group" aria-label="Show orders" className="-mx-5 mt-6 flex gap-2 overflow-x-auto px-5 pb-2 [scrollbar-width:none] md:-mx-10 md:px-10">
        {TABS.map(({ status, label }) => {
          const on = query.status === status;
          const count = status === "pending" || status === "quoted" ? waiting[status] : 0;
          return (
            <button
              key={status}
              type="button"
              aria-pressed={on}
              onClick={() => change({ status })}
              className={clsx(
                "flex h-11 shrink-0 items-center gap-2.5 border px-4 text-[15px] font-semibold whitespace-nowrap transition-colors focus-visible:outline-offset-[-4px]",
                on ? "border-brand bg-brand text-ink focus-visible:outline-ink" : "border-[#7a7263] hover:border-chalk",
              )}
            >
              {label}
              {count > 0 && (
                <span className={clsx("grid h-6 min-w-6 place-items-center px-1.5 text-[13px] tabular-nums", on ? "bg-ink text-brand" : "bg-brand text-ink")}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="mt-4">
        {loading ? (
          <OrderListSkeleton count={Math.min(Math.max(orders.length, 3), 8)} />
        ) : orders.length ? (
          <ul className="grid gap-3">
            {orders.map((order) => (
              <Row key={order.number} order={order} />
            ))}
          </ul>
        ) : (
          <div className="border border-night-line px-6 py-16 text-center">
            <p className="text-lg font-semibold">{query.search ? "No order has that number or phone" : EMPTY[query.status]}</p>
            <p className="mx-auto mt-2 max-w-sm text-dust">
              {query.search ? "Type the whole number, such as CS-7K4M2QXP or 71 234 567." : "This page looks for new orders by itself."}
            </p>
          </div>
        )}
      </div>

      {failed && (
        <button
          type="button"
          onClick={() => {
            setFailed(false);
            void load(params, false);
          }}
          className={clsx(LINE_BUTTON, "mt-6")}
        >
          Try loading again
        </button>
      )}

      {pages > 1 && (
        <nav aria-label="Pages" className="mt-6 flex items-center justify-between gap-4">
          <button type="button" disabled={page <= 1} onClick={() => change({ page: page - 1 })} className={clsx(LINE_BUTTON, "disabled:opacity-40")}>
            Previous
          </button>
          <p className="text-[15px] text-dust">
            Page {page} of {pages}
          </p>
          <button type="button" disabled={page >= pages} onClick={() => change({ page: page + 1 })} className={clsx(LINE_BUTTON, "disabled:opacity-40")}>
            Next
          </button>
        </nav>
      )}
    </div>
  );
}

const Row = ({ order: { number, status, placedAt, name, place, photos, count, subtotal, delivery, lbpRate } }: { order: OrderRow }) => (
  <li>
    <Link
      href={`/admin/orders/${number}`}
      prefetch={false}
      className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-5 gap-y-3 border border-night-line bg-night-side p-4 transition-colors hover:border-dust sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_12rem_11rem]"
    >
      <div className="min-w-0">
        <p className="truncate text-lg font-semibold">{name ?? "Unreadable name"}</p>
        <p className="mt-0.5 truncate text-[15px] text-dust">{place}</p>
      </div>
      <div className="flex items-center gap-2 max-lg:hidden">
        {photos.map((photo, i) => (
          <span key={i} className="relative size-12 overflow-hidden bg-night-lift">
            <Photo src={photo} alt="" sizes="96px" className="object-cover" />
          </span>
        ))}
        {!photos.length && <ShoppingBag size={20} aria-hidden className="text-dust" />}
        <span className="ml-1 text-[15px] text-dust">{count === 1 ? "1 piece" : `${count} pieces`}</span>
      </div>
      <div className="max-lg:col-start-1 max-lg:row-start-2">
        <StatusTag status={status} />
        <p className="mt-1.5 text-[13px] text-dust">
          {number}, {formatDateTime(placedAt)}
        </p>
      </div>
      <div className="self-start text-right max-lg:col-start-2 max-lg:row-start-1 lg:self-center">
        <Money cents={subtotal + (delivery ?? 0)} rate={lbpRate} className="text-lg font-bold" />
      </div>
    </Link>
  </li>
);
