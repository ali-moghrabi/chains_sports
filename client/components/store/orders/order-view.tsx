"use client";

import { ArrowLeft, MessageCircle, ShoppingBag } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ApiError, errorText } from "@/lib/api";
import { formatDate, type Order, type OrderItem, ordersApi } from "@/lib/orders-api";
import { useFresh } from "@/lib/use-fresh";
import { refreshWaiting } from "@/lib/waiting-orders";
import { aboutOrderLink } from "@/lib/whatsapp";
import { Panel } from "../../panel";
import { Photo } from "../../photo";
import { PixelButton } from "../../pixel-button";
import { useStoreSettings } from "../settings-provider";
import { Calculating } from "../calculating";
import { CHECKOUT_GRID, PAGE } from "../page-grid";
import { Money } from "../price";
import { OrderSteps } from "./status";

const LOOK_EVERY = 15_000;

function headline({ status, delivery, cancelledBy, cancelReason, contact }: Order): { title: string; text: string } {
  const city = contact?.city ?? "your area";
  switch (status) {
    case "pending":
      return {
        title: "We got your order",
        text: `We’re checking it and working out the delivery price to ${city}. It shows up here, and then you decide. Nothing is final yet.`,
      };
    case "quoted":
      return {
        title: "Your delivery price is ready",
        text: `The store accepted your order. ${delivery ? "Check the total" : "Delivery is free"}, then confirm it so we can send it to ${city}.`,
      };
    case "confirmed":
      return { title: "Order confirmed", text: `We’re getting it ready for ${city}. Pay in cash when it arrives.` };
    case "delivered":
      return { title: "Delivered", text: "Thank you for ordering from Chains Sports. Enjoy your training." };
    case "cancelled":
      return {
        title: "Order cancelled",
        text: cancelledBy === "store" ? cancelReason || "The store couldn’t take this order. Message us if you have a question." : "You cancelled this order.",
      };
  }
}

/** One order with everything the customer can do about it. Follows what the shop does while it is open. */
export function OrderView({ initial }: { initial: Order }) {
  const [order, setOrder] = useState(initial);
  const [busy, setBusy] = useState<"confirm" | "cancel" | null>(null);
  const [problem, setProblem] = useState("");
  const [asking, setAsking] = useState(false);
  const [origin, setOrigin] = useState("");
  const whatsapp = useStoreSettings()?.whatsapp;
  const answering = useRef(false);
  const { number, status, version, items, subtotal, delivery, total, lbpRate, contact } = order;
  const open = status === "pending" || status === "quoted";
  const { title, text } = headline(order);

  useEffect(() => setOrigin(window.location.origin), []);

  // An older answer that arrives late never replaces a newer one.
  const show = (next: Order) => setOrder((current) => (next.version >= current.version ? next : current));
  const look = async () => {
    if (answering.current) return;
    try {
      show(await ordersApi.get(number));
    } catch {
      // The page keeps what it knows and asks again later.
    }
  };
  useFresh(() => void look(), LOOK_EVERY, open || status === "confirmed");

  const answer = async (what: "confirm" | "cancel") => {
    if (answering.current) return;
    answering.current = true;
    setBusy(what);
    setProblem("");
    try {
      show(await ordersApi[what](number, version));
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setProblem(errorText(error));
      answering.current = false;
      if (error instanceof ApiError && error.status === 409) await look();
    }
    answering.current = false;
    setBusy(null);
    setAsking(false);
    void refreshWaiting();
  };

  return (
    <div className={PAGE}>
      <Link href="/orders" className="-my-2 inline-flex items-center gap-2 py-2 text-[15px] font-medium text-steel hover:text-ink hover:underline focus-visible:outline-ink">
        <ArrowLeft size={17} aria-hidden /> My orders
      </Link>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`${status}${version}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="mt-5"
        >
          <h1 className="display text-[clamp(2.25rem,6vw,4.5rem)] text-balance">{title}</h1>
          <p role="status" className="mt-5 max-w-2xl text-lg wrap-anywhere">
            {text}
          </p>
        </motion.div>
      </AnimatePresence>
      {status !== "cancelled" && <OrderSteps status={status} />}

      <div className={CHECKOUT_GRID}>
        <section aria-labelledby="items" className="max-lg:order-2">
          <h2 id="items" className="text-2xl font-bold">
            Products
          </h2>
          <ul className="mt-3">
            {items.map((item) => (
              <Item key={JSON.stringify([item.slug, item.size, item.color])} item={item} rate={lbpRate} />
            ))}
          </ul>
          {contact && (
            <>
              <h2 className="mt-10 text-2xl font-bold">Delivery to</h2>
              <address className="mt-3 leading-relaxed wrap-anywhere not-italic">
                <span className="block font-semibold">{contact.name}</span>
                <span className="block">{contact.phone}</span>
                <span className="block">
                  {contact.city}, {contact.region}
                </span>
                <span className="block whitespace-pre-line">{contact.address}</span>
                {contact.note && <span className="mt-2 block whitespace-pre-line text-steel">Note: {contact.note}</span>}
              </address>
            </>
          )}
        </section>

        <section aria-labelledby="total" className="bg-ink p-5 text-white max-lg:order-1 sm:p-7 lg:sticky lg:top-24">
          <h2 id="total" className="flex flex-wrap items-baseline justify-between gap-x-4 text-2xl font-bold">
            {number}
            <span className="text-[15px] font-normal text-white/70">{formatDate(order.placedAt)}</span>
          </h2>
          <dl className="mt-5 grid grid-cols-[1fr_auto] items-baseline gap-y-4 border-t border-white/25 pt-5">
            <dt>Products</dt>
            <dd className="text-right font-semibold">
              <Money cents={subtotal} rate={lbpRate} />
            </dd>
            <dt>Delivery</dt>
            <dd className="text-right font-semibold">
              {delivery === null ? (
                status === "pending" ? <Calculating /> : "Not priced"
              ) : delivery === 0 ? (
                "Free"
              ) : (
                <Money cents={delivery} rate={lbpRate} />
              )}
            </dd>
            {total !== null && (
              <div className="col-span-2 flex items-baseline justify-between gap-4 border-t border-white/25 pt-4">
                <dt className="text-lg font-bold">Total</dt>
                <dd className="text-right text-3xl font-bold">
                  <Money cents={total} rate={lbpRate} />
                </dd>
              </div>
            )}
          </dl>

          <div role="alert">
            {problem && <p className="mt-5 bg-white px-4 py-3 text-[15px] font-medium text-signal">{problem}</p>}
          </div>
          {status === "quoted" && (
            <PixelButton
              onClick={() => void answer("confirm")}
              aria-disabled={!!busy}
              className="mt-6 -mb-2 h-14! w-full border-brand! bg-brand px-3! text-ink! focus-visible:outline-white"
            >
              {busy === "confirm" ? "Confirming…" : "Yes, confirm my order"}
            </PixelButton>
          )}
          {whatsapp && (
            <PixelButton
              href={aboutOrderLink(order, origin, whatsapp)}
              target="_blank"
              rel="noopener"
              className="mt-5 h-14! w-full gap-2.5 px-3! focus-visible:outline-white"
            >
              <MessageCircle size={20} aria-hidden className="shrink-0" />
              {status === "pending" ? "Tell us on WhatsApp too" : "Message us on WhatsApp"}
            </PixelButton>
          )}
          {open && (
            <button
              type="button"
              onClick={() => setAsking(true)}
              className="mx-auto mt-3 block h-11 px-4 text-[15px] font-medium text-white/80 underline underline-offset-4 hover:text-white"
            >
              Cancel order
            </button>
          )}
        </section>
      </div>

      <Panel open={asking} onClose={() => setAsking(false)} side="center" title="Cancel this order?" className="p-5 md:p-7">
        <p className="mt-3 text-steel">The store won’t send it. You can’t undo this, but you can always order again.</p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <PixelButton variant="light" onClick={() => setAsking(false)} className="px-3!">
            Keep it
          </PixelButton>
          <PixelButton variant="solid" onClick={() => void answer("cancel")} aria-disabled={!!busy} className="px-3!">
            {busy === "cancel" ? "Cancelling…" : "Cancel order"}
          </PixelButton>
        </div>
      </Panel>
    </div>
  );
}

function Item({ item: { slug, name, photo, color, size, quantity, price }, rate }: { item: OrderItem; rate: number | null }) {
  return (
    <li className="flex gap-4 border-b border-black/12 py-5">
      <div className="relative grid size-20 shrink-0 place-items-center overflow-hidden bg-[#e8e6de] text-black/25 sm:size-24">
        {photo ? <Photo src={photo} alt="" sizes="192px" className="object-cover" /> : <ShoppingBag size={26} aria-hidden />}
      </div>
      <div className="min-w-0 flex-1">
        <Link
          href={`/product/${slug}`}
          prefetch={false}
          className="leading-snug font-semibold wrap-break-word decoration-brand decoration-2 underline-offset-4 hover:underline focus-visible:outline-ink"
        >
          {name}
        </Link>
        <p className="mt-1 text-[15px] text-steel">
          {[`Quantity ${quantity}`, color, size && `Size\u00a0${size}`].filter(Boolean).join(", ")}
        </p>
      </div>
      <Money cents={price * quantity} rate={rate} className="text-right font-bold" />
    </li>
  );
}
