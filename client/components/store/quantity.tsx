"use client";

import clsx from "clsx";
import { Minus, Plus } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";

type Props = {
  value: number;
  most: number;
  onChange: (value: number) => void;
  /** Whose quantity it is, where several are on screen. */
  of?: string;
  className?: string;
};

/** Minus, the number, plus. */
export function Quantity({ value, most, onChange, of, className }: Props) {
  const about = of ? ` of ${of}` : "";
  return (
    <div role="group" aria-label={`Quantity${about}`} className={clsx("flex shrink-0 items-center border border-black/30", className)}>
      <Step label={`One less${about}`} disabled={value <= 1} onClick={() => onChange(value - 1)}>
        <Minus size={18} />
      </Step>
      <output aria-live="polite" className="w-8 overflow-hidden text-center font-semibold tabular-nums">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            className="block"
            initial={{ y: "-60%", opacity: 0 }}
            animate={{ y: "0%", opacity: 1 }}
            exit={{ y: "60%", opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </output>
      <Step label={`One more${about}`} disabled={value >= most} onClick={() => onChange(value + 1)}>
        <Plus size={18} />
      </Step>
    </div>
  );
}

function Step({ label, ...props }: { label: string } & React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      aria-label={label}
      className="grid h-full w-11 place-items-center transition-colors enabled:hover:bg-brand focus-visible:-outline-offset-4 focus-visible:outline-ink disabled:cursor-default disabled:text-black/30"
      {...props}
    />
  );
}
