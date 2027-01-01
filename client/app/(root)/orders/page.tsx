import { ArrowRight, ShoppingBag } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { PixelButton } from "@/components/pixel-button";
import { Photo } from "@/components/photo";
import { Calculating } from "@/components/store/calculating";
import { Rise } from "@/components/store/motion";
import { StatusTag } from "@/components/store/orders/status";
import { PAGE } from "@/components/store/page-grid";
import { Money } from "@/components/store/price";
import { customerFetch } from "@/lib/customer-fetch";
import { formatDate, type MyOrders } from "@/lib/orders-api";

export const metadata: Metadata = { title: "My orders", robots: { index: false } };

const PHOTOS_SHOWN = 4;

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const wanted = Math.min(1000, Math.max(1, Math.trunc(Number((await searchParams).page)) || 1));
  const found = await customerFetch<MyOrders>(`/orders?page=${wanted}`, "/orders");
  const { orders = [], page = 1, pages = 1 } = found ?? {};

  return (
    <div className={PAGE}>
      <h1 className="display text-[clamp(2.25rem,6vw,4.5rem)]">My orders</h1>
      {!orders.length && (
        <div className="mt-8">
          <p className="text-lg">You haven’t ordered anything yet.</p>
          <PixelButton href="/shop" variant="solid" className="mt-6">
            Go to the shop
          </PixelButton>
        </div>
      )}
      <ul className="mt-8 grid gap-4 md:mt-10">
        {orders.map(({ number, status, placedAt, items, subtotal, delivery, lbpRate }, i) => (
          <Rise as="li" key={number} order={Math.min(i, 5)}>
            <Link
              href={`/orders/${number}`}
              prefetch={false}
              className="group grid gap-x-6 gap-y-5 border border-black/15 bg-white p-5 transition-colors hover:border-ink focus-visible:outline-ink sm:grid-cols-[minmax(0,1fr)_auto] sm:p-6"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <StatusTag status={status} />
                  <p className="text-[15px] text-steel">
                    {number}, {formatDate(placedAt)}
                  </p>
                </div>
                <div className="mt-4 flex items-center gap-2">
                  {items.slice(0, PHOTOS_SHOWN).map(({ photo, name }, at) => (
                    <span key={at} title={name} className="relative grid size-14 place-items-center overflow-hidden bg-[#e8e6de] text-black/25">
                      {photo ? <Photo src={photo} alt={name} sizes="112px" className="object-cover" /> : <ShoppingBag size={20} role="img" aria-label={name} />}
                    </span>
                  ))}
                  {items.length > PHOTOS_SHOWN && <span className="px-1 font-semibold text-steel">+{items.length - PHOTOS_SHOWN}</span>}
                </div>
              </div>
              <div className="flex items-end justify-between gap-6 sm:flex-col sm:text-right">
                <div>
                  <Money cents={subtotal + (delivery ?? 0)} rate={lbpRate} className="text-2xl font-bold" />
                  {status === "pending" && (
                    <p className="mt-1 text-sm text-steel">
                      Delivery: <Calculating />
                    </p>
                  )}
                </div>
                <span className="flex items-center gap-2 font-semibold decoration-brand decoration-2 underline-offset-4 group-hover:underline">
                  {status === "quoted" ? "Check and confirm" : "See order"} <ArrowRight size={18} aria-hidden />
                </span>
              </div>
            </Link>
          </Rise>
        ))}
      </ul>
      {pages > 1 && (
        <nav aria-label="Pages" className="mt-8 flex items-center justify-between gap-4">
          {page > 1 ? <PixelButton href={`/orders?page=${page - 1}`} variant="light">Newer</PixelButton> : <span />}
          <p className="text-steel">
            Page {page} of {pages}
          </p>
          {page < pages ? <PixelButton href={`/orders?page=${page + 1}`} variant="light">Older</PixelButton> : <span />}
        </nav>
      )}
    </div>
  );
}
