"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { errorText } from "@/lib/api";
import { type ProductPage, productParams, type ProductQuery, productsApi } from "@/lib/products-api";
import { useToast } from "../toast";

/** Typing has ended when no letter came for this long. Only then the address changes and the backend is asked. */
const TYPING_PAUSE = 300;
/** How long an answer may be shown again without asking the backend. */
const FRESH_FOR = 60_000;
const LAST_LIST = "admin-products";

/** The list's address as the admin last saw it, with its search, category and page. */
export const lastListPath = () => `/admin/products${sessionStorage.getItem(LAST_LIST) ?? ""}`;

/**
 * The products for a search. Fast in three ways: one request once typing ends, a newer
 * search cancels the older one, and a search done a moment ago shows at once from memory.
 * A cleared search, another category and another page don't wait.
 * `waiting` is true until the list for the current search is there. The page shows a skeleton meanwhile.
 */
export function useProducts(query: ProductQuery, start: ProductPage) {
  const search = query.search.trim().replace(/\s+/g, " ").toLowerCase();
  const params = productParams({ ...query, search });
  const [shown, setShown] = useState({ params, version: 0, result: start });
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);
  const memory = useRef(new Map<string, { result: ProductPage; at: number }>());
  const previous = useRef({ params, search, version });
  const toast = useToast();

  // The list that came with the page counts as a search done a moment ago.
  useEffect(() => {
    memory.current.set(shown.params, { result: shown.result, at: Date.now() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const before = previous.current;
    previous.current = { params, search, version };
    const address = params && `?${params}`;
    // Remembered at once, so opening a product right after typing still leads back to this search.
    sessionStorage.setItem(LAST_LIST, address);
    // Nothing new: the first render, whose list came with the page.
    if (before.params === params && before.version === version) return;

    const pause = search && before.search !== search ? TYPING_PAUSE : 0;
    // Keeps the search in the address, so reloading or coming back shows the same list.
    const addressTimer = setTimeout(() => window.history.replaceState(null, "", `/admin/products${address}`), pause);

    const known = memory.current.get(params);
    if (known && Date.now() - known.at < FRESH_FOR) {
      setShown({ params, version, result: known.result });
      setFailed(false);
      return () => clearTimeout(addressTimer);
    }
    const request = new AbortController();
    const load = async () => {
      try {
        const result = await productsApi.list(params, request.signal);
        memory.current.set(params, { result, at: Date.now() });
        setShown({ params, version, result });
        setFailed(false);
      } catch (error) {
        if (request.signal.aborted) return;
        setFailed(true);
        toast.error("Products not loaded", errorText(error));
      }
    };
    const timer = setTimeout(load, pause);
    return () => {
      clearTimeout(addressTimer);
      clearTimeout(timer);
      request.abort();
    };
  }, [params, search, version, toast]);

  /** Loads the list again, after something was deleted or when loading failed. */
  const reload = useCallback(() => {
    memory.current.clear();
    setFailed(false);
    setVersion((current) => current + 1);
  }, []);

  return { result: shown.result, waiting: (shown.params !== params || shown.version !== version) && !failed, failed, reload };
}
