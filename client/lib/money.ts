const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

/** 2550 becomes "$25.50". */
export const formatUsd = (cents: number) => usd.format(cents / 100);

/** "25.5" becomes 2550. null when it isn't a price. */
export function toCents(text: string): number | null {
  const match = /^\$?\s*(\d{1,6})(?:[.,](\d{1,2}))?$/.exec(text.trim());
  if (!match) return null;
  const cents = Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
  return cents > 0 ? cents : null;
}
