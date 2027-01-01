"use client";

import { useEffect, useRef } from "react";

/** Calls `load` every so often while the tab is in view, and at once when someone returns to it. */
export function useFresh(load: () => void, every: number, on = true) {
  const latest = useRef(load);
  useEffect(() => {
    latest.current = load;
  });
  useEffect(() => {
    if (!on) return;
    const look = () => void (!document.hidden && latest.current());
    const timer = setInterval(look, every);
    document.addEventListener("visibilitychange", look);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", look);
    };
  }, [every, on]);
}
