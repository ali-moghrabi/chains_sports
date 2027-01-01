"use client";

import { createContext, use, useEffect, useState } from "react";
import { api } from "@/lib/api";

const RateContext = createContext<number | null>(null);

/** Lebanese pounds for one dollar, or null when the shop shows dollars only. */
export const useRate = () => use(RateContext);

/** `rate` comes with the page. It is undefined when the backend didn't answer in time, and then the browser asks. */
export function RateProvider({ rate, children }: { rate: number | null | undefined; children: React.ReactNode }) {
  const [asked, setAsked] = useState<number | null>(null);
  useEffect(() => {
    if (rate !== undefined) return;
    api.get<{ lbpRate: number | null }>("/currency").then(
      ({ data }) => setAsked(data.lbpRate),
      () => {},
    );
  }, [rate]);
  return <RateContext value={rate === undefined ? asked : rate}>{children}</RateContext>;
}
