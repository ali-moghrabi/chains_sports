import clsx from "clsx";
import type { OrderStatus } from "@/lib/orders-api";

export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Needs delivery price",
  quoted: "Waiting for customer",
  confirmed: "Confirmed",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const LOOKS: Record<OrderStatus, string> = {
  pending: "bg-brand text-ink",
  quoted: "ring-1 ring-brand ring-inset text-brand",
  confirmed: "bg-chalk text-ink",
  delivered: "bg-night-lift text-chalk",
  cancelled: "bg-night-lift text-dust",
};

export const StatusTag = ({ status }: { status: OrderStatus }) => (
  <span className={clsx("inline-flex h-7 items-center px-2.5 text-[13px] font-semibold whitespace-nowrap", LOOKS[status])}>
    {STATUS_LABELS[status]}
  </span>
);
