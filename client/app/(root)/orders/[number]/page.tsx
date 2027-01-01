import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { OrderView } from "@/components/store/orders/order-view";
import { customerFetch } from "@/lib/customer-fetch";
import type { Order } from "@/lib/orders-api";

export const metadata: Metadata = { title: "Your order", robots: { index: false } };

export default async function OrderPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  if (!/^CS-[A-Z0-9]{8}$/.test(number)) notFound();
  // The backend only gives it to the customer who placed it.
  const found = await customerFetch<{ order: Order }>(`/orders/${number}`, `/orders/${number}`);
  if (!found) notFound();
  return <OrderView key={number} initial={found.order} />;
}
