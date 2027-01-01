import type { Metadata } from "next";
import { CheckoutForm } from "@/components/store/checkout-form";
import { Message } from "@/components/store/message";
import { PAGE } from "@/components/store/page-grid";
import { PixelButton } from "@/components/pixel-button";
import type { CartLine } from "@/lib/cart";
import { customerFetch } from "@/lib/customer-fetch";
import type { Contact } from "@/lib/orders-api";
import { getProduct } from "@/lib/store-api";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

type Query = Record<string, string | string[] | undefined>;
const EMPTY: Contact = { name: "", phone: "", region: "", city: "", address: "", note: "" };

/** "Order now" on a product page puts the choice in the address. Without one, the cart is ordered. */
async function readChoice(query: Query): Promise<CartLine | "gone" | null> {
  const one = (name: string) => (typeof query[name] === "string" ? query[name] : null);
  const slug = one("product");
  if (!slug) return null;
  const product = /^[a-z0-9-]{1,160}$/.test(slug) ? (await getProduct(slug))?.product : null;
  const variant = product?.variants.find(({ color, size }) => color === one("color") && size === one("size"));
  if (!product || !variant?.available) return "gone";
  const { color, size, price, available } = variant;
  const quantity = Math.min(Math.max(1, Math.trunc(Number(one("quantity"))) || 1), available);
  return { slug, name: product.name, photo: product.photos[0] ?? null, color, size, price, available, quantity };
}

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<Query> }) {
  const query = await searchParams;
  const text = new URLSearchParams(Object.entries(query).flatMap(([key, value]) => (typeof value === "string" ? [[key, value]] : [])));
  const [single, last] = await Promise.all([
    readChoice(query),
    customerFetch<{ contact: Contact | null }>("/orders/last-contact", `/checkout${text.size ? `?${text}` : ""}`),
  ]);

  if (single === "gone") {
    return (
      <Message title="Just sold out" text="That product can’t be ordered at the moment.">
        <PixelButton href="/shop" variant="solid">
          Go to the shop
        </PixelButton>
      </Message>
    );
  }

  return (
    <div className={PAGE}>
      <h1 className="display text-[clamp(2.25rem,6vw,4.5rem)]">Checkout</h1>
      {/* The note belonged to the last order only. */}
      <CheckoutForm contact={{ ...EMPTY, ...last?.contact, note: "" }} single={single} />
    </div>
  );
}
