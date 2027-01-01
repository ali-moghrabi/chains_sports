"use client";

import clsx from "clsx";
import Link from "next/link";
import { useEffect, useRef } from "react";

const CELL = 9;
const SHADES = ["#f5b800", "#ffc61f", "#e6ab00", "#ffd34f", "#d99f00"];

type Cell = { delay: number; shade: number; next: number };

type Variant = "outline" | "solid" | "light";

type PixelButtonProps = {
  /** outline sits on photos and dark areas, solid on light ones. light is for a second button next to a solid one. */
  variant?: Variant;
} & (({ href: string; prefetch?: false } & React.ComponentProps<"a">) | ({ href?: undefined } & React.ComponentProps<"button">));

const VARIANTS: Record<Variant, string> = {
  outline: "border-white text-white",
  solid: "border-ink bg-ink text-white focus-visible:outline-ink",
  light: "border-ink bg-white text-ink focus-visible:outline-ink",
};

/**
 * The store's button: a link when it has an `href`, otherwise a real button.
 * On hover or keyboard focus, small yellow squares fill it in random order,
 * then keep shifting shade while the pointer stays on it.
 */
export function PixelButton({ variant = "outline", className, children, ...props }: PixelButtonProps) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = root.current;
    const cv = canvas.current;
    const ctx = cv?.getContext("2d");
    if (!el || !cv || !ctx) return;

    let frame = 0;
    let cells: Cell[] = [];
    let cols = 0;
    let start = 0;
    let leaving = 0;

    const pick = () => Math.floor(Math.random() * SHADES.length);

    const setup = () => {
      const { width, height } = el.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      cv.width = Math.round(width * dpr);
      cv.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(width / CELL);
      cells = Array.from({ length: cols * Math.ceil(height / CELL) }, () => ({
        delay: Math.random() * 220,
        shade: pick(),
        next: 400 + Math.random() * 1600,
      }));
    };

    const draw = (now: number) => {
      const elapsed = now - start;
      const out = leaving ? now - leaving : 0;
      ctx.clearRect(0, 0, cv.width, cv.height);
      let visible = 0;
      cells.forEach((cell, i) => {
        if (elapsed < cell.delay || (leaving && out > cell.delay)) return;
        if (elapsed > cell.next) {
          cell.shade = pick();
          cell.next = elapsed + 500 + Math.random() * 1500;
        }
        visible++;
        ctx.fillStyle = SHADES[cell.shade];
        ctx.fillRect((i % cols) * CELL, Math.floor(i / cols) * CELL, CELL, CELL);
      });
      frame = leaving && !visible ? 0 : requestAnimationFrame(draw);
    };

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");

    const enter = () => {
      if (still.matches || (frame && !leaving)) return;
      cancelAnimationFrame(frame);
      setup();
      leaving = 0;
      start = performance.now();
      frame = requestAnimationFrame(draw);
    };
    const leave = () => {
      if (frame && !leaving && !el.matches(":hover, :focus-visible")) leaving = performance.now();
    };
    const focus = () => el.matches(":focus-visible") && enter();

    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    el.addEventListener("focus", focus);
    el.addEventListener("blur", leave);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
      el.removeEventListener("focus", focus);
      el.removeEventListener("blur", leave);
    };
  }, []);

  const shared = {
    className: clsx(
      "relative isolate inline-flex h-12 items-center justify-center overflow-hidden border px-8",
      "text-[15px] font-semibold transition-colors duration-200",
      "hover:border-brand hover:text-ink focus-visible:border-brand focus-visible:text-ink active:border-brand",
      "motion-reduce:hover:bg-brand motion-reduce:focus-visible:bg-brand",
      VARIANTS[variant],
      className,
    ),
    children: (
      <>
        <canvas ref={canvas} aria-hidden className="absolute inset-0 -z-10 size-full" />
        {children}
      </>
    ),
  };

  // A page of our own store opens without reloading the site.
  if (props.href?.startsWith("/")) {
    return <Link {...props} {...shared} ref={root as React.RefObject<HTMLAnchorElement | null>} />;
  }
  if (props.href !== undefined) {
    const { prefetch: _, ...link } = props;
    return <a {...link} {...shared} ref={root as React.RefObject<HTMLAnchorElement | null>} />;
  }
  return <button type="button" {...props} {...shared} ref={root as React.RefObject<HTMLButtonElement | null>} />;
}
