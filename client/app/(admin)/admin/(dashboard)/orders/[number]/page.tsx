import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderDetail } from "@/components/admin/orders/order-detail";
import { adminFetch } from "@/lib/admin-fetch";
import type { StoreCurrency } from "@/lib/currency-api";
import type { AdminOrder } from "@/lib/orders-api";
import { requireAdmin } from "@/lib/require-admin";

export const metadata: Metadata = { title: "Order" };

export default async function OrderPage({ params }: { params: Promise<{ number: string }> }) {
  await requireAdmin();
  const { number } = await params;
  if (!/^CS-[A-Z0-9]{8}$/.test(number)) notFound();
  const [found, { lbpRate }] = await Promise.all([
    adminFetch<{ order: AdminOrder }>(`/orders/${number}`, { missing: "null" }),
    adminFetch<StoreCurrency>("/currency"),
  ]);
  if (!found) notFound();
  return <OrderDetail key={number} initial={found.order} rate={lbpRate} />;
}
