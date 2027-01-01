import type { CartLine } from "./cart";
import { formatLbp, formatUsd } from "./money";
import type { Order } from "./orders-api";

/** Very long web addresses can fail to open, so a large order names only the first products. */
const ITEMS_SHOWN = 15;

type Named = Pick<CartLine, "slug" | "name">;

/** Opens a chat with this message already written. Whoever opened it still presses send. */
const whatsappLink = (message: string, to = "") => `https://wa.me/${to.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;

const page = (origin: string, { slug }: Named) => `${origin}/product/${slug}`;

/** The customer writes to the shop, whose number is `to`, about an order that is already saved. */
export const aboutOrderLink = ({ number, items, subtotal, total }: Order, origin: string, to: string) =>
  whatsappLink(
    [
      `Hello Chains Sports, this is about my order ${number}.`,
      items.map(({ quantity, name, color, size }) => `${quantity} x ${[name, color, size && `size ${size}`].filter(Boolean).join(", ")}`).slice(0, ITEMS_SHOWN).join("\n") +
        (items.length > ITEMS_SHOWN ? `\nand ${items.length - ITEMS_SHOWN} more` : ""),
      total === null ? `*Products: ${formatUsd(subtotal)}*, delivery not priced yet` : `*Total: ${formatUsd(total)}* with delivery`,
      `${origin}/orders/${number}`,
    ].join("\n\n"),
    to,
  );

/** The shop tells the customer that the delivery price is ready. */
export const tellPriceLink = ({ number, contact, delivery, total, lbpRate }: Order, origin: string) => {
  const price = (cents: number) => `${formatUsd(cents)}${lbpRate ? ` (${formatLbp(cents, lbpRate)})` : ""}`;
  return whatsappLink(
    [
      `Hello ${contact?.name}, this is Chains Sports about your order ${number}.`,
      `Delivery to ${contact?.city}: ${delivery ? price(delivery) : "free"}\n*Total: ${price(total ?? 0)}*, paid in cash on delivery`,
      `Please confirm your order here:\n${origin}/orders/${number}`,
    ].join("\n\n"),
    contact?.phone,
  );
};

/** An empty chat with a customer. */
export const chatLink = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;

export const askLink = (wish: Named, origin: string, to: string) =>
  whatsappLink(`Hello Chains Sports, will "${wish.name}" be available again?\n${page(origin, wish)}`, to);
