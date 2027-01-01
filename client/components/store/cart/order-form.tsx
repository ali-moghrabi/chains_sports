"use client";

import clsx from "clsx";
import { ArrowLeft, MessageCircle } from "lucide-react";
import { useId, useRef, useState } from "react";
import { emptyCart, openDrawer, type Order, useCart } from "@/lib/cart";
import { type Delivery, getDelivery, keepTyped, LONGEST, rememberDelivery } from "@/lib/delivery";
import { formatUsd } from "@/lib/money";
import { orderLink } from "@/lib/whatsapp";
import { PixelButton } from "../../pixel-button";

const FIELDS = [
  { key: "name", label: "Your name", hint: "", missing: "Enter your name", autoComplete: "name" },
  { key: "area", label: "City or area", hint: "Such as Hamra, Beirut", missing: "Enter your city or area", autoComplete: "address-level2" },
  {
    key: "address",
    label: "Address",
    hint: "Street, building, floor and a landmark nearby",
    missing: "Enter your address",
    autoComplete: "street-address",
  },
] as const;

/** Asks where the order goes, then opens WhatsApp with everything written. Only ever drawn in the browser. */
export default function OrderForm({ order }: { order: Order }) {
  const cart = useCart();
  const fromCart = order === "cart";
  const wishes = fromCart ? cart.filter((line) => line.available > 0) : [order];
  const [delivery, setDelivery] = useState(getDelivery);
  const [remember, setRemember] = useState(true);
  const [checked, setChecked] = useState(false);
  const [sent, setSent] = useState(false);
  const form = useRef<HTMLDivElement>(null);
  const id = useId();

  const tidy: Delivery = { name: delivery.name.trim(), area: delivery.area.trim(), address: delivery.address.trim() };
  const count = wishes.reduce((sum, { quantity }) => sum + quantity, 0);
  const total = wishes.reduce((sum, { price, quantity }) => sum + price * quantity, 0);

  const change = (key: keyof Delivery, value: string) => {
    const next = { ...delivery, [key]: value };
    setDelivery(next);
    keepTyped(next);
  };

  const onSend = (e: React.MouseEvent) => {
    const missing = FIELDS.find(({ key }) => !tidy[key]);
    if (missing) {
      e.preventDefault();
      setChecked(true);
      form.current?.querySelector<HTMLElement>(`[name="${missing.key}"]`)?.focus();
      return;
    }
    rememberDelivery(tidy, remember);
    // The link itself opens WhatsApp, which no browser blocks. It has to stay on the page until it has done that.
    setTimeout(() => setSent(true));
  };

  if (sent) {
    return (
      <div className="mt-8">
        <p role="status" className="text-2xl font-bold">
          Did you send the message?
        </p>
        <p className="mt-2 text-steel">We get your order once you press send in WhatsApp.</p>
        <div className="mt-6 grid gap-3">
          <PixelButton
            variant="solid"
            onClick={() => {
              if (fromCart) emptyCart();
              openDrawer(null);
            }}
            className="h-14! px-3!"
          >
            {fromCart ? "Yes, empty my cart" : "Yes, it’s sent"}
          </PixelButton>
          <PixelButton variant="light" onClick={() => setSent(false)} className="h-14! px-3!">
            Not yet, go back
          </PixelButton>
        </div>
      </div>
    );
  }

  if (!wishes.length) return <p className="mt-8 font-medium">Nothing in your cart can be ordered now.</p>;

  return (
    <div ref={form} className="flex flex-1 flex-col">
      {fromCart && (
        <button
          type="button"
          onClick={() => openDrawer("cart")}
          className="mt-1 flex h-11 items-center gap-2 self-start text-[15px] font-medium underline decoration-brand decoration-2 underline-offset-4 hover:decoration-ink focus-visible:outline-ink"
        >
          <ArrowLeft size={17} aria-hidden /> Back to cart
        </button>
      )}
      <div className="mt-5 grid gap-5">
        {FIELDS.map(({ key, label, hint, missing, autoComplete }) => {
          const error = checked && !tidy[key];
          const Field = key === "address" ? "textarea" : "input";
          return (
            <div key={key}>
              <label htmlFor={id + key} className="mb-2 block text-[15px] font-semibold">
                {label}
              </label>
              <Field
                id={id + key}
                name={key}
                value={delivery[key]}
                maxLength={LONGEST[key]}
                autoComplete={autoComplete}
                required
                aria-invalid={error}
                aria-describedby={error || hint ? `${id}${key}-about` : undefined}
                onChange={(e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => change(key, e.target.value)}
                onKeyDown={(e: React.KeyboardEvent) => {
                  // Enter confirms a suggestion of some keyboards first, and starts a new line in the address.
                  if (e.key === "Enter" && !e.nativeEvent.isComposing && key !== "address") form.current?.querySelector<HTMLAnchorElement>("a[target]")?.click();
                }}
                className={clsx(
                  "block w-full border bg-white px-4 text-base outline-none",
                  "shadow-[0_0_0_0_var(--color-brand)] transition-[box-shadow,border-color] duration-200",
                  "focus:border-ink focus:shadow-[0_4px_0_0_var(--color-brand)]",
                  error ? "border-signal" : "border-ink/45 hover:border-ink",
                  key === "address" ? "h-24 resize-none py-3" : "h-13",
                )}
              />
              {(error || hint) && (
                <p id={`${id}${key}-about`} className={clsx("mt-2 text-sm", error ? "font-medium text-signal" : "text-steel")}>
                  {error ? missing : hint}
                </p>
              )}
            </div>
          );
        })}
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px]">
          <input
            type="checkbox"
            checked={remember}
            onChange={(e) => setRemember(e.target.checked)}
            className="size-5 shrink-0 cursor-pointer accent-ink focus-visible:outline-ink"
          />
          Remember this on my device
        </label>
      </div>

      <div className="mt-auto pt-6">
        <dl className="grid grid-cols-[1fr_auto] items-baseline gap-y-1.5 border-t border-black/15 pt-4">
          <dt className="font-semibold">
            Subtotal <span className="font-normal text-steel">({count === 1 ? "1 item" : `${count} items`})</span>
          </dt>
          <dd className="text-right text-2xl font-bold tabular-nums">{formatUsd(total)}</dd>
          <dt className="text-[15px] text-steel">Delivery</dt>
          <dd className="text-right text-[15px] text-steel">Agreed on WhatsApp</dd>
        </dl>
        <PixelButton
          variant="solid"
          href={orderLink(wishes, window.location.origin, tidy)}
          target="_blank"
          rel="noopener"
          onClick={onSend}
          className="mt-4 h-14! w-full gap-2.5 px-3!"
        >
          <MessageCircle size={20} aria-hidden className="shrink-0" /> Continue to WhatsApp
        </PixelButton>
        <p className="mt-3 text-center text-sm text-steel">Pay cash on delivery</p>
      </div>
    </div>
  );
}
