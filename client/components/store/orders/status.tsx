import clsx from "clsx";
import type { OrderStatus } from "@/lib/orders-api";

const LABELS: Record<OrderStatus, string> = {
  pending: "Calculating delivery",
  quoted: "Needs your confirmation",
  confirmed: "Confirmed",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

const LOOKS: Record<OrderStatus, string> = {
  pending: "bg-white text-ink ring-1 ring-ink ring-inset",
  quoted: "bg-brand text-ink",
  confirmed: "bg-ink text-white",
  delivered: "bg-ink text-white",
  cancelled: "bg-black/10 text-steel",
};

export const StatusTag = ({ status }: { status: OrderStatus }) => (
  <span className={clsx("inline-flex h-7 items-center px-2.5 text-[13px] font-semibold whitespace-nowrap", LOOKS[status])}>
    {LABELS[status]}
  </span>
);

const STEPS = ["Ordered", "Delivery price", "You confirm", "Delivered"];
/** How many steps are done, and so which one is going on now. */
const DONE: Record<Exclude<OrderStatus, "cancelled">, number> = { pending: 1, quoted: 2, confirmed: 3, delivered: 4 };

/** Four bars that fill as the order moves on. */
export function OrderSteps({ status }: { status: Exclude<OrderStatus, "cancelled"> }) {
  const done = DONE[status];
  return (
    <ol className="mt-10 grid grid-cols-4 gap-1.5 sm:gap-2">
      {STEPS.map((step, i) => (
        <li key={step} aria-current={i === done ? "step" : undefined}>
          <span aria-hidden className="relative block h-2.5 overflow-hidden bg-black/12">
            {i < done && <span className="absolute inset-0 bg-ink" />}
            {i === done && <span className="pixel-blink absolute inset-0 bg-brand" />}
          </span>
          <span className={clsx("mt-2.5 block text-[13px] leading-tight sm:text-[15px]", i <= done ? "font-semibold" : "text-steel")}>
            {step}
            {i < done && <span className="sr-only">, done</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
