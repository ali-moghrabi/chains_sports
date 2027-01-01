"use client";

import { useSyncExternalStore } from "react";

const never = () => () => {};

/** The page to continue with, kept while someone switches between login and sign-up. Such as "?next=%2Fcheckout". */
export const useNextQuery = () =>
  useSyncExternalStore(
    never,
    () => {
      const next = new URLSearchParams(window.location.search).get("next");
      return next ? `?next=${encodeURIComponent(next)}` : "";
    },
    () => "",
  );
