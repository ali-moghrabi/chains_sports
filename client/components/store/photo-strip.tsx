"use client";

import clsx from "clsx";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";

/**
 * A row of photos that is swiped with the browser's own scrolling. The number of the photo
 * is always read from where the row stands, so swiping, arrows and thumbnails can't disagree.
 */
export function useStrip(count: number, start = 0) {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(start);

  useEffect(() => {
    if (!start) return;
    // After the next frame, because a dialog around the strip has no size before it opens.
    const frame = requestAnimationFrame(() => {
      const strip = ref.current;
      strip?.scrollTo({ left: start * strip.clientWidth, behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [start]);

  const goTo = (next: number) => {
    const strip = ref.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    strip?.scrollTo({ left: ((next + count) % count) * strip.clientWidth, behavior: still ? "instant" : "smooth" });
  };
  const onScroll = () => {
    const strip = ref.current;
    if (strip?.clientWidth) setIndex(Math.round(strip.scrollLeft / strip.clientWidth));
  };

  return { ref, index, goTo, onScroll };
}

export function PhotoStrip({
  strip,
  className,
  children,
}: {
  strip: ReturnType<typeof useStrip>;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      ref={strip.ref}
      onScroll={strip.onScroll}
      className={clsx(
        "flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] *:w-full *:shrink-0 *:snap-center *:snap-always",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Square arrows, joined together like the ones on the home page. */
export function StripArrows({ strip, className }: { strip: ReturnType<typeof useStrip>; className?: string }) {
  const button = "grid size-12 place-items-center transition-colors hover:bg-brand hover:text-ink focus-visible:-outline-offset-4";
  return (
    <div className={clsx("flex divide-x divide-white/25 bg-ink text-white", className)}>
      <button type="button" aria-label="Previous photo" onClick={() => strip.goTo(strip.index - 1)} className={button}>
        <ArrowLeft size={18} />
      </button>
      <button type="button" aria-label="Next photo" onClick={() => strip.goTo(strip.index + 1)} className={button}>
        <ArrowRight size={18} />
      </button>
    </div>
  );
}
