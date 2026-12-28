"use client";

import clsx from "clsx";
import { motion, MotionConfig } from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

const HEADLINES: Record<string, string> = {
  "/login": "Get back on the rings",
  "/signup": "Join the chain",
};

export function AuthPhoto() {
  const pathname = usePathname();

  return (
    <aside className="relative h-44 overflow-hidden bg-ink text-white sm:h-56 lg:sticky lg:top-0 lg:h-svh">
      <Image
        src="/auth/rings.jpg"
        alt=""
        fill
        sizes="(min-width: 1024px) 50vw, 100vw"
        quality={85}
        loading="eager"
        fetchPriority="high"
        className="object-cover object-[50%_62%] lg:object-center"
      />
      <div className="absolute inset-0 bg-linear-to-t from-black/70 via-black/10 to-black/40" />
      <PixelEdge
        side="bottom"
        className="inset-x-0 bottom-0 h-12 w-full lg:hidden"
      />
      <PixelEdge
        side="right"
        className="inset-y-0 right-0 hidden h-full w-30 lg:block"
      />

      <Link
        href="/"
        aria-label="Chains Sports, home"
        className="display absolute top-5 left-5 py-2 text-xl sm:left-10 lg:top-8 lg:text-2xl"
      >
        Chains<span className="text-brand"> Sports</span>
      </Link>

      <MotionConfig reducedMotion="user">
        <p
          aria-hidden
          className="display absolute bottom-10 left-10 hidden max-w-[9ch] overflow-hidden pb-1 text-[clamp(3rem,5vw,5.5rem)] lg:block"
        >
          <motion.span
            key={pathname}
            className="block"
            initial={{ y: "105%" }}
            animate={{ y: "0%" }}
            transition={{ duration: 0.8, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          >
            {HEADLINES[pathname]}
          </motion.span>
        </p>
      </MotionConfig>
    </aside>
  );
}

const DEPTH = 5;
const LENGTH = 36;

/** Breaks the photo into the same squares as our buttons where it meets the form. */
function PixelEdge({
  side,
  className,
}: {
  side: "right" | "bottom";
  className: string;
}) {
  const cell = side === "right" ? 24 : 12;
  const size = { depth: DEPTH * cell, length: LENGTH * cell };
  const vertical = side === "right";
  const id = `pixel-edge-${side}`;

  const squares = Array.from({ length: DEPTH * LENGTH }, (_, i) => {
    const depth = i % DEPTH;
    const along = Math.floor(i / DEPTH);
    // A fixed scramble, so the server and the browser draw the same pattern.
    const noise =
      (((depth + 1) * 73856093) ^ ((along + 7) * 19349663) ^ (i * 83492791)) >>>
      0;
    if (noise % 100 >= ((depth + 1) / DEPTH) ** 1.6 * 88) return null;
    const yellow = depth < DEPTH - 1 && noise % 7 === 0;
    return (
      <rect
        key={i}
        x={(vertical ? depth : along) * cell}
        y={(vertical ? along : depth) * cell}
        width={cell}
        height={cell}
        className={yellow ? "pixel-blink fill-brand" : "fill-chalk"}
        style={
          yellow ? { animationDelay: `${(noise % 40) / -10}s` } : undefined
        }
      />
    );
  });

  return (
    <svg
      aria-hidden
      shapeRendering="crispEdges"
      className={clsx("absolute", className)}
    >
      <pattern
        id={id}
        patternUnits="userSpaceOnUse"
        width={vertical ? size.depth : size.length}
        height={vertical ? size.length : size.depth}
      >
        {squares}
      </pattern>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}
