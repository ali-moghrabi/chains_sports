"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { getOptions, openDrawer } from "@/lib/cart";
import type { StoreCard, StoreOptions } from "@/lib/store-api";
import { Skeleton } from "../../skeleton";
import { useSkeleton } from "../../use-skeleton";
import { BuyBox } from "../buy-box";
import { ChoicesSkeleton } from "../skeletons";

/** Color, size and quantity of a product card, without leaving the page. */
export default function QuickAdd({ card, open }: { card: StoreCard; open: boolean }) {
  const { slug, name, category, photos } = card;
  /** undefined while loading, null when it left the store. */
  const [product, setProduct] = useState<StoreOptions | null>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const loading = product === undefined && !failed;
  const skeleton = useSkeleton(loading);

  // Asks again each time it opens. An answer from the last minute is there at once.
  useEffect(() => {
    if (!open) return;
    let left = false;
    getOptions(slug).then(
      (found) => {
        if (left) return;
        setProduct(found);
        setFailed(false);
      },
      () => !left && setFailed(true),
    );
    return () => {
      left = true;
    };
  }, [slug, open, attempt]);

  return (
    <>
      <div className="mt-5 flex items-center gap-4">
        {photos[0] && (
          <div className="relative size-24 shrink-0 bg-[#e8e6de]">
            <Image src={photos[0]} alt="" fill sizes="192px" className="object-cover" />
          </div>
        )}
        <div className="min-w-0">
          <p className="text-sm text-steel">{category}</p>
          <p className="mt-1 text-lg leading-snug font-bold wrap-break-word">{name}</p>
          <Link
            href={`/product/${slug}`}
            onClick={() => openDrawer(null)}
            className="inline-block py-1.5 text-[15px] font-medium underline decoration-brand decoration-2 underline-offset-4 hover:decoration-ink focus-visible:outline-ink"
          >
            See all details
          </Link>
        </div>
      </div>
      {skeleton && (
        <Skeleton label="Loading choices">
          <ChoicesSkeleton />
        </Skeleton>
      )}
      {!skeleton && product && <BuyBox product={product} />}
      {!skeleton && product === null && (
        <p role="status" className="mt-8 font-medium">
          This product is no longer in the store.
        </p>
      )}
      {!skeleton && product === undefined && failed && (
        <div role="alert" className="mt-8">
          <p className="font-medium">We can’t load the choices right now.</p>
          <button
            type="button"
            onClick={() => {
              setFailed(false);
              setAttempt(attempt + 1);
            }}
            className="mt-4 h-12 bg-brand px-8 font-semibold focus-visible:outline-ink"
          >
            Try again
          </button>
        </div>
      )}
    </>
  );
}
