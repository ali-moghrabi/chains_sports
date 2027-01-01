"use client";

import clsx from "clsx";
import { formatLbp, formatUsd } from "@/lib/money";
import { useRate } from "./rate-provider";

const PER: Record<string, string> = { pair: "a pair", set: "a set", pack: "a pack" };

/** "from $45.00 a pair LBP 4,028,000". Says nothing about single pieces, which is what everyone expects. */
export function Price({ from, to = from, soldAs }: { from: number; to?: number; soldAs: string }) {
  const rate = useRate();
  return (
    <>
      {to > from && <span className="text-[0.65em] font-medium text-steel">from </span>}
      <span className="tabular-nums">{formatUsd(from)}</span>
      {PER[soldAs] && <span className="text-[0.65em] font-medium text-steel"> {PER[soldAs]}</span>}
      {rate && (
        <>
          {" "}
          <span className="inline-block text-[max(0.55em,0.8125rem)] font-medium whitespace-nowrap text-steel tabular-nums">
            {formatLbp(from, rate)}
          </span>
        </>
      )}
    </>
  );
}

/** An amount in dollars with the pounds under it. Orders give their own `rate`, everything else uses the store's. */
export function Money({ cents, rate, className }: { cents: number; rate?: number | null; className?: string }) {
  const current = useRate();
  const lbp = rate === undefined ? current : rate;
  return (
    <span className={clsx("block tabular-nums", className)}>
      {formatUsd(cents)}
      {lbp && <span className="block text-[max(0.55em,0.8125rem)] leading-snug font-medium whitespace-nowrap opacity-70">{formatLbp(cents, lbp)}</span>}
    </span>
  );
}
