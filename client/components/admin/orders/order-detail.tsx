"use client";

import clsx from "clsx";
import { ArrowLeft, Check, MessageCircle, Phone, ShoppingBag, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ApiError, errorText } from "@/lib/api";
import { toCents } from "@/lib/money";
import { type AdminOrder, adminOrdersApi, formatDateTime, type OrderStatus } from "@/lib/orders-api";
import { refreshStore } from "@/lib/refresh-store";
import { useFresh } from "@/lib/use-fresh";
import { chatLink, tellPriceLink } from "@/lib/whatsapp";
import { Panel } from "../../panel";
import { Photo } from "../../photo";
import { Money } from "../../store/price";
import { FIELD, HINT, LABEL, LINE_BUTTON, YELLOW_BUTTON } from "../fields";
import { useToast } from "../toast";
import { StatusTag } from "./status";

const CARD = "border border-night-line bg-night-side p-5 md:p-6";
const TITLES: Record<OrderStatus, string> = {
  pending: "Set the delivery price",
  quoted: "Amount to collect",
  confirmed: "Amount to collect",
  delivered: "Collected",
  cancelled: "Amounts",
};
const LOOK_EVERY = 20_000;
const kilos = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

const toText = (cents: number | null) => (cents === null ? "" : (cents / 100).toFixed(cents % 100 ? 2 : 0));
/** Like toCents, but free delivery is fine too. */
const toDelivery = (text: string) => (/^\$?\s*0+([.,]0{1,2})?$/.test(text.trim()) ? 0 : toCents(text));

/** `rate` is the store's rate now. It becomes the order's own when the delivery price is sent. */
export function OrderDetail({ initial, rate }: { initial: AdminOrder; rate: number | null }) {
  const [order, setOrder] = useState(initial);
  const [price, setPrice] = useState(() => toText(initial.delivery));
  const [wrong, setWrong] = useState(false);
  const [busy, setBusy] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");
  const [origin, setOrigin] = useState("");
  const answering = useRef(false);
  const field = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const { number, status, version, items, subtotal, delivery, total, lbpRate, contact, account, history, intact } = order;

  useEffect(() => setOrigin(window.location.origin), []);

  const show = (next: AdminOrder) => setOrder((current) => (next.version >= current.version ? next : current));
  const look = async () => {
    if (answering.current) return;
    // A failure changes nothing on screen. The next look comes by itself.
    await adminOrdersApi.get(number).then(show, () => {});
  };
  useFresh(() => void look(), LOOK_EVERY, status !== "delivered" && status !== "cancelled");

  const act = async (send: () => Promise<AdminOrder>, done: string, failed: string, stockMoved: boolean) => {
    if (answering.current) return;
    answering.current = true;
    setBusy(true);
    try {
      show(await send());
      toast.success(done, number);
      // The store shows how many are left.
      if (stockMoved) void refreshStore();
    } catch (error) {
      toast.error(failed, errorText(error));
      answering.current = false;
      if (error instanceof ApiError && error.status === 409) await look();
    }
    answering.current = false;
    setBusy(false);
    setCancelling(false);
  };

  const cents = toDelivery(price);
  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (cents === null) {
      setWrong(true);
      field.current?.focus();
      return;
    }
    void act(
      () => adminOrdersApi.quote(number, version, cents),
      status === "quoted" ? "Delivery price changed" : "Order accepted, waiting for the customer",
      "Delivery price not sent",
      status === "pending",
    );
  };

  const weighed = items.filter(({ weightKg }) => weightKg);
  const weight = weighed.reduce((sum, { weightKg, quantity }) => sum + (weightKg ?? 0) * quantity, 0);
  const unweighed = items.length - weighed.length;
  const priceOpen = status === "pending" || status === "quoted";

  return (
    <div>
      <Link href="/admin/orders" className="-my-2 inline-flex items-center gap-2 py-2 text-[15px] font-medium text-dust hover:text-chalk">
        <ArrowLeft size={17} aria-hidden /> Orders
      </Link>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        <h1 className="display text-3xl md:text-4xl">{number}</h1>
        <span role="status">
          <StatusTag status={status} />
        </span>
        <p className="text-[15px] text-dust">Placed {formatDateTime(order.placedAt)}</p>
      </div>

      {!intact && (
        <p role="alert" className="mt-6 flex gap-3 bg-signal p-4 font-medium text-white">
          <TriangleAlert size={22} aria-hidden className="shrink-0" />
          This order was changed outside the store, directly in the database. Don’t trust its amounts, and don’t send it. It can no
          longer be changed here.
        </p>
      )}

      <div className="mt-8 grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div className="grid gap-5 max-xl:order-2 2xl:grid-cols-2 2xl:items-start">
          <section aria-labelledby="products" className={CARD}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h2 id="products" className="text-xl font-bold">
                Products
              </h2>
              <p className="text-[15px] text-dust">
                {weighed.length > 0 && <span className="font-semibold text-chalk">{kilos.format(weight)} kg</span>}
                {unweighed > 0 && `${weighed.length ? ", " : ""}${unweighed} without a weight`}
              </p>
            </div>
            <ul className="mt-3 divide-y divide-night-line">
              {items.map(({ slug, name, photo, size, color, price, quantity, weightKg }) => (
                <li key={JSON.stringify([slug, size, color])} className="flex gap-4 py-4 last:pb-0">
                  <span className="relative grid size-16 shrink-0 place-items-center overflow-hidden bg-night-lift text-dust">
                    {photo ? <Photo src={photo} alt="" sizes="128px" className="object-cover" /> : <ShoppingBag size={22} aria-hidden />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="leading-snug font-semibold wrap-break-word">{name}</p>
                    <p className="mt-1 text-[15px] text-dust">
                      <span className="font-semibold text-chalk">{quantity} x</span>{" "}
                      {[color, size && `Size\u00a0${size}`, weightKg && `${kilos.format(weightKg)} kg each`].filter(Boolean).join(", ")}
                    </p>
                  </div>
                  <Money cents={price * quantity} rate={lbpRate} className="text-right font-semibold" />
                </li>
              ))}
            </ul>
          </section>

          <div className="grid gap-5">
            <section aria-labelledby="customer" className={CARD}>
              <h2 id="customer" className="text-xl font-bold">
                Customer
              </h2>
              {contact ? (
                <>
                  <address className="mt-3 leading-relaxed wrap-anywhere not-italic">
                    <span className="block text-lg font-semibold">{contact.name}</span>
                    <span className="block font-semibold text-brand">
                      {contact.city}, {contact.region}
                    </span>
                    <span className="block whitespace-pre-line">{contact.address}</span>
                    {contact.note && (
                      <span className="mt-3 block border-l-4 border-brand pl-3 whitespace-pre-line">{contact.note}</span>
                    )}
                  </address>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <a href={`tel:${contact.phone}`} className={LINE_BUTTON}>
                      <Phone size={18} aria-hidden /> {contact.phone}
                    </a>
                    <a href={chatLink(contact.phone)} target="_blank" rel="noopener noreferrer" className={LINE_BUTTON}>
                      <MessageCircle size={18} aria-hidden /> WhatsApp
                    </a>
                  </div>
                </>
              ) : (
                <p className="mt-3 text-flare">
                  These details can’t be read. They only open with the ORDERS_SECRET that the server had when the order was placed.
                </p>
              )}
              {account && <p className="mt-4 text-[15px] wrap-anywhere text-dust">Account: {account.email}</p>}
            </section>

            <section aria-labelledby="history" className={CARD}>
              <h2 id="history" className="text-xl font-bold">
                History
              </h2>
              <ol className="mt-3 grid gap-3 text-[15px]">
                {history.map(({ status: step, at, side, delivery: asked }, i) => (
                  <li key={i} className="flex justify-between gap-4">
                    <span>
                      {step === "pending" && "Customer placed the order"}
                      {step === "quoted" && (
                        <>
                          Store {history[i - 1]?.status === "quoted" ? "changed the delivery price to" : "accepted it with delivery at"}{" "}
                          {asked ? <span className="font-semibold">${toText(asked)}</span> : "no charge"}
                        </>
                      )}
                      {step === "confirmed" && "Customer confirmed"}
                      {step === "delivered" && "Store marked it delivered"}
                      {step === "cancelled" && `${side === "store" ? "Store" : "Customer"} cancelled it`}
                    </span>
                    <span className="shrink-0 text-dust">{formatDateTime(at)}</span>
                  </li>
                ))}
              </ol>
              {order.cancelReason && <p className="mt-4 border-l-4 border-flare pl-3 wrap-anywhere">{order.cancelReason}</p>}
            </section>
          </div>
        </div>

        <section aria-labelledby="amounts" className={clsx(CARD, "max-xl:order-1 xl:sticky xl:top-6", priceOpen && "border-brand!")}>
          <h2 id="amounts" className="text-xl font-bold">
            {TITLES[status]}
          </h2>
          {status === "quoted" && (
            <p className="mt-2 text-dust">Not final yet. The customer still has to confirm this total on the website.</p>
          )}

          {priceOpen && (
            <form noValidate onSubmit={send} className="mt-5">
              <label htmlFor="delivery-price" className={LABEL}>
                Delivery price in USD
              </label>
              <div className="relative">
                <span aria-hidden className="absolute inset-y-0 left-4 grid place-items-center text-dust">
                  $
                </span>
                <input
                  ref={field}
                  id="delivery-price"
                  inputMode="decimal"
                  autoComplete="off"
                  maxLength={10}
                  placeholder="0.00"
                  value={price}
                  disabled={!intact}
                  aria-invalid={wrong}
                  aria-describedby="delivery-hint"
                  onChange={(e) => {
                    setPrice(e.target.value);
                    setWrong(false);
                  }}
                  className={clsx(FIELD, "pl-8!")}
                />
              </div>
              <p id="delivery-hint" className={clsx(HINT, wrong && "text-flare!")}>
                {wrong ? "Enter a price like 5 or 5.50, or 0 for free delivery." : "Enter 0 for free delivery."}
              </p>
              <Amounts subtotal={subtotal} delivery={cents} total={cents === null ? null : subtotal + cents} rate={rate} />
              <button
                type="submit"
                aria-disabled={busy || !intact}
                disabled={!intact || (status === "quoted" && cents === delivery)}
                className={clsx(YELLOW_BUTTON, "mt-5 h-12! w-full disabled:opacity-40")}
              >
                {busy ? "Sending…" : status === "pending" ? "Accept order and send price" : "Change the price"}
              </button>
              {status === "pending" && <p className={HINT}>This also takes the products off your stock.</p>}
            </form>
          )}
          {!priceOpen && <Amounts subtotal={subtotal} delivery={delivery} total={total} rate={lbpRate} />}

          {intact && status === "quoted" && contact && (
            <a href={tellPriceLink(order, origin)} target="_blank" rel="noopener noreferrer" className={clsx(LINE_BUTTON, "mt-3 h-12! w-full")}>
              <MessageCircle size={18} aria-hidden /> Tell {contact.name.split(" ")[0]} on WhatsApp
            </a>
          )}
          {intact && status === "confirmed" && (
            <button
              type="button"
              aria-disabled={busy}
              onClick={() => void act(() => adminOrdersApi.deliver(number, version), "Order delivered", "Order not changed", false)}
              className={clsx(YELLOW_BUTTON, "mt-5 h-12! w-full")}
            >
              <Check size={20} aria-hidden /> Mark as delivered
            </button>
          )}
          {intact && (priceOpen || status === "confirmed") && (
            <button
              type="button"
              onClick={() => setCancelling(true)}
              className="mx-auto mt-3 block h-11 px-4 text-[15px] font-medium text-flare underline-offset-4 hover:underline"
            >
              Cancel order
            </button>
          )}
        </section>
      </div>

      <Panel open={cancelling} onClose={() => setCancelling(false)} side="center" title="Cancel this order?" dark className="p-5 md:p-7">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void act(() => adminOrdersApi.cancel(number, version, reason), "Order cancelled", "Order not cancelled", status !== "pending");
          }}
        >
          <p className="mt-3 text-dust">
            You can’t undo this.{status !== "pending" && " The products go back into your stock."}
          </p>
          <label htmlFor="cancel-reason" className={clsx(LABEL, "mt-5")}>
            Reason for the customer (optional)
          </label>
          <textarea
            id="cancel-reason"
            maxLength={200}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={clsx(FIELD, "h-24! resize-none py-3")}
          />
          <div className="mt-6 flex gap-3">
            <button type="button" onClick={() => setCancelling(false)} className={clsx(LINE_BUTTON, "h-12! flex-1 px-3!")}>
              Keep it
            </button>
            <button
              type="submit"
              aria-disabled={busy}
              className="h-12 flex-1 bg-flare px-3 text-[15px] font-semibold text-ink transition-colors hover:bg-[#ffa397] focus-visible:outline-chalk aria-disabled:opacity-70"
            >
              {busy ? "Cancelling…" : "Cancel order"}
            </button>
          </div>
        </form>
      </Panel>
    </div>
  );
}

type AmountsProps = { subtotal: number; delivery: number | null; total: number | null; rate: number | null };

const Amounts = ({ subtotal, delivery, total, rate }: AmountsProps) => (
  <dl className="mt-5 grid grid-cols-[1fr_auto] items-baseline gap-y-3 border-t border-night-line pt-5">
    <dt className="text-dust">Products</dt>
    <dd className="text-right font-semibold">
      <Money cents={subtotal} rate={rate} />
    </dd>
    <dt className="text-dust">Delivery</dt>
    <dd className="text-right font-semibold">
      {delivery === null ? "Not set" : delivery === 0 ? "Free" : <Money cents={delivery} rate={rate} />}
    </dd>
    <div className="col-span-2 flex items-baseline justify-between gap-4 border-t border-night-line pt-4">
      <dt className="text-lg font-bold">Total</dt>
      <dd className="text-right text-2xl font-bold">{total === null ? "Not set" : <Money cents={total} rate={rate} />}</dd>
    </div>
  </dl>
);
