"use client";

import clsx from "clsx";
import { Check, TriangleAlert, X } from "lucide-react";
import { AnimatePresence, motion, MotionConfig } from "motion/react";
import { createContext, use, useEffect, useMemo, useRef, useState } from "react";

type Kind = "success" | "error";
type Toast = { id: number; kind: Kind; title: string; text?: string };
type Show = (title: string, text?: string) => void;

const MAX_SHOWN = 3;
/** Errors stay longer, since the admin may have to act on them. */
const STAY = { success: "5s", error: "10s" };

const ToastContext = createContext<Record<Kind, Show> | null>(null);

/** `const toast = useToast()`, then `toast.success("Product added", name)` or `toast.error(message)`. */
export function useToast() {
  const toast = use(ToastContext);
  if (!toast) throw new Error("useToast needs a ToastProvider above it");
  return toast;
}

/** Sits in the dashboard's layout, so a toast stays on screen while the admin moves to another page. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const nextId = useRef(1);
  const layer = useRef<HTMLDivElement>(null);

  const toast = useMemo(() => {
    const show =
      (kind: Kind): Show =>
      (title, text) =>
        setToasts((current) =>
          // An older error is settled by now: it was fixed, or this is what went wrong next.
          [...current.filter((other) => other.kind !== "error"), { id: nextId.current++, kind, title, text }].slice(-MAX_SHOWN),
        );
    return { success: show("success"), error: show("error") };
  }, []);

  const newest = toasts.at(-1);
  const newestId = newest?.id;

  // A popover is drawn above everything that was open before it. A dialog opened later covers it,
  // so a message that comes then gets a new popover. Hiding and showing the same one would stop
  // the toasts' animations halfway and leave them on screen.
  const [layerKey, setLayerKey] = useState(0);
  useEffect(() => {
    if (newestId !== undefined && document.querySelector("dialog[open]")) setLayerKey(newestId);
  }, [newestId]);
  useEffect(() => layer.current?.showPopover?.(), [layerKey]);

  const read = (kind: Kind) => (newest?.kind === kind ? `${newest.title}. ${newest.text ?? ""}` : "");

  return (
    <ToastContext value={toast}>
      {children}
      {/* What screen readers say. These stay on the page, because many ignore a message that arrives with its box. */}
      <p role="status" className="sr-only">
        {read("success")}
      </p>
      <p role="alert" className="sr-only">
        {read("error")}
      </p>
      <div
        key={layerKey}
        ref={layer}
        popover="manual"
        className="pointer-events-none fixed inset-auto right-0 bottom-0 m-0 w-full max-w-md overflow-visible border-0 bg-transparent p-4 sm:p-6"
      >
        <MotionConfig reducedMotion="user">
          <ul className="flex flex-col gap-3">
            <AnimatePresence mode="popLayout">
              {toasts.map((item) => (
                <ToastCard
                  key={item.id}
                  toast={item}
                  onClose={() => setToasts((current) => current.filter(({ id }) => id !== item.id))}
                />
              ))}
            </AnimatePresence>
          </ul>
        </MotionConfig>
      </div>
    </ToastContext>
  );
}

function ToastCard({ ref, toast: { kind, title, text }, onClose }: { ref?: React.Ref<HTMLLIElement>; toast: Toast; onClose: () => void }) {
  const failed = kind === "error";
  const Icon = failed ? TriangleAlert : Check;

  return (
    <motion.li
      ref={ref}
      layout
      initial={{ opacity: 0, x: 48 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 48, transition: { duration: 0.18 } }}
      transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      className={clsx(
        "toast pointer-events-auto relative flex min-h-18 overflow-hidden shadow-[0_1.25rem_2.5rem_rgb(0_0_0/0.55)]",
        failed ? "bg-signal text-white" : "bg-night-lift text-chalk ring-1 ring-night-line",
      )}
    >
      <span className={clsx("relative grid w-14 shrink-0 place-items-center", failed ? "bg-[#8f1a12]" : "bg-brand text-ink")}>
        <Icon size={24} strokeWidth={2.5} aria-hidden />
        <Pixels className={failed ? "fill-[#8f1a12]" : "fill-brand"} />
      </span>
      <div className="min-w-0 flex-1 self-center py-3.5 pr-1 pl-7">
        <p className="font-semibold wrap-break-word">{title}</p>
        {text && <p className={clsx("mt-0.5 text-sm wrap-break-word", failed ? "text-white" : "text-dust")}>{text}</p>}
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close message"
        className={clsx(
          "grid size-11 shrink-0 place-items-center transition-colors focus-visible:outline-offset-[-3px]",
          failed ? "hover:bg-black/20 focus-visible:outline-white" : "text-dust hover:text-chalk",
        )}
      >
        <X size={18} aria-hidden />
      </button>
      {/* The bar is also the clock: the toast closes when it runs out. Pointing at the toast stops it. */}
      <span
        aria-hidden
        onAnimationEnd={onClose}
        style={{ animationDuration: STAY[kind] }}
        className={clsx("toast-timer absolute inset-x-0 bottom-0 h-1", failed ? "bg-white/70" : "bg-brand")}
      />
    </motion.li>
  );
}

/** The loose squares on the edge of the icon, like those on our buttons and login photo. */
function Pixels({ className }: { className: string }) {
  const squares = [[0, 0], [1, 0], [0, 2], [0, 3], [1, 3], [2, 3], [0, 5], [1, 6], [0, 7], [0, 8], [1, 8], [0, 10], [2, 10], [0, 11], [1, 11]];
  return (
    <svg aria-hidden shapeRendering="crispEdges" className={clsx("absolute top-0 left-full h-24 w-6", className)}>
      {squares.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x * 6} y={y * 6} width={6} height={6} />
      ))}
    </svg>
  );
}
