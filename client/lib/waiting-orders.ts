"use client";

import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { ordersApi } from "./orders-api";

const FRESH_MS = 30_000;
let waiting = 0;
let asked = 0;
const listeners = new Set<() => void>();

function set(next: number) {
  waiting = next;
  listeners.forEach((listener) => listener());
}

/** Asks how many orders wait for the customer's yes. Call it after they answered one. */
export async function refreshWaiting() {
  asked = Date.now();
  // Only a dot in the navbar, so a failure is no reason to bother anyone.
  set(await ordersApi.waiting().catch(() => waiting));
}

/** For the dot in the navbar. Looks again on the next page, and when the customer returns to this tab. */
export function useWaitingOrders(signedIn: boolean): number {
  const pathname = usePathname();
  useEffect(() => {
    if (!signedIn) {
      asked = 0;
      set(0);
      return;
    }
    const look = () => void (!document.hidden && Date.now() - asked > FRESH_MS && refreshWaiting());
    look();
    document.addEventListener("visibilitychange", look);
    return () => document.removeEventListener("visibilitychange", look);
  }, [signedIn, pathname]);

  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => waiting,
    () => 0,
  );
}
