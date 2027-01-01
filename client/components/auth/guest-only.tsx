"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { adminPath } from "@/lib/admin-path";
import { storePath } from "@/lib/store-path";
import { useAuth } from "./auth-provider";

/** Sends signed-in shoppers to the store, including right after they log in or sign up. */
export function GuestOnly() {
  const { user } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!user) return;
    const next = new URLSearchParams(window.location.search).get("next");
    // Back to the page they asked for. A full page load, so the server checks them afresh.
    const store = storePath(next);
    if (store !== "/") window.location.replace(store);
    else if (next && user.role === "admin") window.location.replace(adminPath(next));
    else router.replace("/");
  }, [user, router]);

  return null;
}
