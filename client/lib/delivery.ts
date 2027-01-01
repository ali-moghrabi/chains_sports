/** Where an order goes. It only travels inside the WhatsApp message and never reaches our own servers. */
export type Delivery = { name: string; area: string; address: string };

/** The longest each may be. Together they keep the WhatsApp link short enough to open. */
export const LONGEST: Record<keyof Delivery, number> = { name: 80, area: 80, address: 300 };

const KEY = "chains-delivery";
const EMPTY: Delivery = { name: "", area: "", address: "" };

let typed: Delivery | undefined;

/** What was typed on this page before, or else what this device remembers from an earlier order. */
export function getDelivery(): Delivery {
  if (typed) return typed;
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (typeof saved !== "object" || !saved) return EMPTY;
    const part = (key: keyof Delivery) => {
      const value = (saved as Partial<Record<keyof Delivery, unknown>>)[key];
      return typeof value === "string" ? value.slice(0, LONGEST[key]) : "";
    };
    return { name: part("name"), area: part("area"), address: part("address") };
  } catch {
    return EMPTY;
  }
}

export const keepTyped = (delivery: Delivery) => void (typed = delivery);

/** Fills in the form by itself next time, or forgets it. */
export function rememberDelivery(delivery: Delivery, remember: boolean) {
  try {
    if (remember) localStorage.setItem(KEY, JSON.stringify(delivery));
    else localStorage.removeItem(KEY);
  } catch {
    // Storage is full or turned off. The next order then starts with an empty form.
  }
}
