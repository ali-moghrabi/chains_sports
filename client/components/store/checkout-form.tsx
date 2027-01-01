"use client";

import { ShoppingBag } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ApiError, errorText } from "@/lib/api";
import {
  type CartLine,
  changeLines,
  checkCart,
  countItems,
  emptyCart,
  type LineChange,
  lineId,
  subtotal,
  useCart,
  withChange,
} from "@/lib/cart";
import { formatUsd } from "@/lib/money";
import { type Contact, ordersApi } from "@/lib/orders-api";
import { REGIONS } from "@/lib/regions";
import { loginPath } from "@/lib/store-path";
import { PixelButton } from "../pixel-button";
import { Field } from "./field";
import { CHECKOUT_GRID } from "./page-grid";
import { Money } from "./price";
import { CLOSED, useStoreSettings } from "./settings-provider";

type Key = keyof Contact;
const MISSING: Partial<Record<Key, string>> = {
  name: "Enter your name",
  phone: "Enter your phone number",
  region: "Choose your region",
  city: "Enter your city or village",
  address: "Enter your address",
};
/** Loose on purpose. The backend knows exactly what a phone number looks like. */
const PHONE = /^\+?[\d\s().-]{7,24}$/;

/** crypto.randomUUID is missing on addresses without https, such as a phone on the same Wi-Fi while testing. */
function newId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join("-");
}

type Props = {
  contact: Contact;
  /** One product that is ordered without the cart. */
  single: CartLine | null;
};

export function CheckoutForm({ contact, single }: Props) {
  const router = useRouter();
  const cart = useCart();
  const settings = useStoreSettings();
  const [one, setOne] = useState(single);
  const lines = one ? [one] : cart;
  const wanted = lines.filter(({ available }) => available > 0);
  const [values, setValues] = useState(contact);
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});
  const [problem, setProblem] = useState("");
  const [pending, setPending] = useState(false);
  // The cart is only known in the browser, so the first drawing leaves it open.
  const [ready, setReady] = useState(!!single);
  // The order was made, and its page is opening. The emptied cart must not show meanwhile.
  const [placed, setPlaced] = useState<CartLine[] | null>(null);
  const form = useRef<HTMLFormElement>(null);
  const attempt = useRef({ what: "", id: "" });

  useEffect(() => {
    setReady(true);
    if (!single) checkCart();
  }, [single]);

  const field = (name: Key) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      setValues({ ...values, [name]: e.target.value });
      if (errors[name]) setErrors({ ...errors, [name]: undefined });
    },
  });

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pending || !wanted.length) return;
    setProblem("");
    const found = Object.fromEntries(
      Object.entries(MISSING).flatMap(([key, text]) => (values[key as Key].trim() ? [] : [[key, text]])),
    ) as Partial<Record<Key, string>>;
    if (!found.phone && !PHONE.test(values.phone.trim())) found.phone = "Enter a phone number like 71 234 567";
    setErrors(found);
    const first = Object.keys(MISSING).find((key) => found[key as Key]);
    if (first) return form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();

    const order = {
      ...values,
      items: wanted.map(({ slug, size, color, quantity, price }) => ({ slug, size, color, quantity, price })),
    };
    // Sending the same order again, such as after a lost connection, never makes a second one.
    const what = JSON.stringify(order);
    if (attempt.current.what !== what) attempt.current = { what, id: newId() };

    setPending(true);
    try {
      const { number } = await ordersApi.place({ ...order, requestId: attempt.current.id });
      setPlaced(lines);
      if (!one) emptyCart();
      router.replace(`/orders/${number}`);
    } catch (error) {
      setPending(false);
      if (error instanceof ApiError && error.status === 401) {
        return window.location.assign(loginPath(window.location.pathname + window.location.search));
      }
      const changes = error instanceof ApiError ? (error.data as { changes?: LineChange[] } | undefined)?.changes : undefined;
      if (changes) {
        if (one) setOne(withChange(one, changes));
        else changeLines(changes);
      }
      setProblem(errorText(error));
    }
  };

  const shown = placed ?? lines;
  if (ready && !shown.length) {
    return (
      <div className="mt-10">
        <p className="text-lg">Your cart is empty.</p>
        <PixelButton href="/shop" variant="solid" className="mt-6">
          Go to the shop
        </PixelButton>
      </div>
    );
  }
  const count = countItems(shown);
  const missing = Math.max(0, (settings?.minOrder ?? 0) - subtotal(shown));
  // Not while its own order page is opening: that order was taken.
  const closed = !placed && settings?.ordersOpen === false;

  return (
    <form ref={form} noValidate method="post" onSubmit={onSubmit} className={CHECKOUT_GRID}>
      <section aria-labelledby="where">
        <h2 id="where" className="text-2xl font-bold">
          Where should we deliver?
        </h2>
        <p className="mt-2 text-steel">We deliver to all of Lebanon. Only the store can read these details.</p>
        <div className="mt-7 grid gap-x-5 gap-y-6 sm:grid-cols-2">
          <Field label="Your name" autoComplete="name" maxLength={80} {...field("name")} />
          <Field
            label="Phone, with WhatsApp if you have it"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            maxLength={24}
            placeholder="71 234 567"
            {...field("phone")}
          />
          <Field as="select" label="Region" autoComplete="address-level1" {...field("region")}>
            <option value="" hidden>
              Choose your region
            </option>
            {REGIONS.map((region) => (
              <option key={region}>{region}</option>
            ))}
          </Field>
          <Field label="City or village" autoComplete="address-level2" maxLength={80} {...field("city")} />
          <Field
            as="textarea"
            label="Address"
            hint="Street, building, floor and a landmark nearby"
            autoComplete="street-address"
            maxLength={300}
            className="sm:col-span-2"
            {...field("address")}
          />
          <Field as="textarea" label="Note (optional)" maxLength={300} className="sm:col-span-2" {...field("note")} />
        </div>
      </section>

      <section aria-labelledby="summary" className="bg-ink p-5 text-white sm:p-7 lg:sticky lg:top-24">
        <h2 id="summary" className="text-2xl font-bold">
          Your order
        </h2>
        <ul className="-mr-2 mt-4 max-h-80 overflow-y-auto pr-2 [scrollbar-color:#666_transparent]">
          {ready && shown.map((line) => <Line key={lineId(line)} line={line} />)}
        </ul>
        <dl className="mt-2 grid grid-cols-[1fr_auto] items-baseline gap-y-3 border-t border-white/25 pt-5">
          <dt>Products ({count})</dt>
          <dd className="text-right text-xl font-bold">
            <Money cents={subtotal(shown)} />
          </dd>
          <dt>Delivery</dt>
          <dd className="text-right font-semibold text-brand">After you order</dd>
        </dl>
        <p className="mt-5 border-l-4 border-brand pl-4 text-[15px] text-white/85">
          We work out your delivery price from the weight and your area. You see it on this website and confirm it before your
          order is final.
        </p>
        <div role="alert">
          {problem && <p className="mt-5 bg-white px-4 py-3 text-[15px] font-medium text-signal">{problem}</p>}
        </div>
        {closed ? (
          <p className="mt-6 bg-white p-4 font-medium text-ink wrap-anywhere">{settings.closedMessage || CLOSED}</p>
        ) : ready && count > 0 && missing > 0 ? (
          <p className="mt-6 bg-white p-4 font-medium text-ink">
            The smallest order is {formatUsd(settings?.minOrder ?? 0)}, without delivery. Add {formatUsd(missing)} more to order.
          </p>
        ) : !ready || count > 0 ? (
          <PixelButton
            type="submit"
            aria-disabled={pending}
            className="mt-6 h-14! w-full border-brand! bg-brand px-3! text-ink! focus-visible:outline-white"
          >
            {pending ? "Placing your order…" : "Place order"}
          </PixelButton>
        ) : (
          <p className="mt-6 bg-white/10 p-4 text-center font-medium">None of these can be ordered now.</p>
        )}
        <p className="mt-3 text-center text-sm text-white/70">Pay cash on delivery</p>
      </section>
    </form>
  );
}

function Line({ line: { name, color, size, photo, price, oldPrice, quantity, available } }: { line: CartLine }) {
  return (
    <li className="flex gap-4 border-b border-white/15 py-4 last:border-0">
      <div className="relative grid size-16 shrink-0 place-items-center bg-white/10 text-white/40">
        {photo ? <Image src={photo} alt="" fill sizes="128px" className="object-cover" /> : <ShoppingBag size={22} aria-hidden />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="leading-snug font-semibold wrap-break-word">{name}</p>
        <p className="mt-0.5 text-sm text-white/70">
          {[available > 0 && `${quantity} x ${formatUsd(price)}`, color, size && `Size\u00a0${size}`].filter(Boolean).join(", ")}
        </p>
        {!available && <p className="mt-0.5 text-sm font-semibold text-flare">Not available now, so not in your order</p>}
        {available > 0 && oldPrice && <p className="mt-0.5 text-sm text-brand">The price was {formatUsd(oldPrice)}</p>}
      </div>
      {available > 0 && <Money cents={price * quantity} className="text-right font-semibold" />}
    </li>
  );
}
