import type { Metadata } from "next";
import { OrderManager, type OrderQuery } from "@/components/admin/orders/order-manager";
import { adminFetch } from "@/lib/admin-fetch";
import type { OrderPage } from "@/lib/orders-api";
import { requireAdmin } from "@/lib/require-admin";

export const metadata: Metadata = { title: "Orders" };

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export default async function OrdersPage({ searchParams }: Props) {
  await requireAdmin();
  const params = await searchParams;
  const one = (name: string) => (typeof params[name] === "string" ? params[name] : "");
  const asked = one("status");
  const query: OrderQuery = {
    // The orders that wait for the shop come first.
    status:
      asked === "all"
        ? ""
        : asked === "quoted" || asked === "confirmed" || asked === "delivered" || asked === "cancelled"
          ? asked
          : "pending",
    search: one("search").slice(0, 30),
    page: Math.min(10_000, Math.max(1, Math.trunc(Number(one("page"))) || 1)),
  };
  const search = new URLSearchParams({ page: String(query.page) });
  if (query.status) search.set("status", query.status);
  if (query.search.trim()) search.set("search", query.search.trim());
  return <OrderManager startQuery={query} startPage={await adminFetch<OrderPage>(`/orders?${search}`)} />;
}
