"use client";

import { useEffect, useRef, useState } from "react";

/** An answer faster than this replaces the old content without a skeleton in between. */
const WAIT = 150;
/** Once a skeleton shows, it stays at least this long, so it never blinks. */
const STAY = 300;

/** Whether to show a skeleton for something that is being fetched again: `useSkeleton(waiting)`. */
export function useSkeleton(waiting: boolean): boolean {
  const [shown, setShown] = useState(false);
  const since = useRef(0);

  useEffect(() => {
    if (waiting === shown) return;
    const delay = waiting ? WAIT : Math.max(0, since.current + STAY - Date.now());
    const timer = setTimeout(() => {
      since.current = Date.now();
      setShown(waiting);
    }, delay);
    return () => clearTimeout(timer);
  }, [waiting, shown]);

  return shown;
}
