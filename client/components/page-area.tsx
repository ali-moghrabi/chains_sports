"use client";

import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { useSkeleton } from "./use-skeleton";

/** The page that was asked for and may still be on its way. */
let target: string | null = null;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

export function startPage(url: string | null) {
  target = url && new URL(url, window.location.href).pathname;
  listeners.forEach((listener) => listener());
}

/** The path that is opening, from the click until its page is there. Otherwise the current path. */
export function useNextPath(): string {
  const pathname = usePathname();
  const next = useSyncExternalStore(subscribe, () => target, () => null);
  useEffect(() => {
    // Arrived, at the page that was asked for or where it sent us instead.
    startPage(null);
  }, [pathname]);
  return next ?? pathname;
}

type Props = {
  /** The skeleton of the page at `path`. null keeps the current page on screen until the next one is there. */
  skeleton: (path: string, current: string) => React.ReactNode;
  children: React.ReactNode;
};

/**
 * Shows the next page's skeleton soon after a click. A loading.tsx alone can't do that: Next.js
 * only shows it once the server has answered, and that answer is what takes long when the backend is slow.
 */
export function PageArea({ skeleton, children }: Props) {
  const pathname = usePathname();
  const next = useNextPath();
  const shape = next === pathname ? null : skeleton(next, pathname);
  const loading = useSkeleton(!!shape) && !!shape;

  useEffect(() => {
    if (loading) window.scrollTo({ top: 0, behavior: "instant" });
  }, [loading]);

  return (
    <>
      {loading && shape}
      {/* Hidden and not removed, so nothing is lost if the next page can't be opened. */}
      <div className={loading ? "hidden" : "contents"}>{children}</div>
    </>
  );
}
