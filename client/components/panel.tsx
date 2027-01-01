"use client";

import clsx from "clsx";
import { X } from "lucide-react";
import { useEffect, useRef } from "react";

/** A native modal dialog that slides in from one side of the screen, or rises in the center or over the whole screen. */
export function Panel({
  open,
  onClose,
  side,
  title,
  dark = false,
  className,
  children,
}: {
  open: boolean;
  onClose: () => void;
  side: "top" | "right" | "left" | "center" | "full";
  title: string;
  /** The admin dashboard's colors. */
  dark?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-label={title}
      // Only when the browser closes it (Escape). Otherwise a panel that gives way to
      // another one would report late and close that one too.
      onClose={() => open && onClose()}
      // A click that lands on the dialog element itself is on the backdrop.
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className={clsx("panel", dark ? "bg-night-side text-chalk scheme-dark" : "bg-white text-ink", `panel-${side}`)}
    >
      <div className={clsx("flex h-full flex-col", className)}>
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${title.toLowerCase()}`}
            className={clsx(
              "-mr-3 grid size-11 place-items-center transition-transform hover:rotate-90",
              !dark && "focus-visible:outline-ink",
            )}
          >
            <X size={22} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
