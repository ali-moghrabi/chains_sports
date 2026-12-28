import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { getAdminAccess } from "./admin-access";
import type { User } from "./auth-api";

/**
 * Call this at the top of every admin page and layout: `const admin = await requireAdmin()`.
 * proxy.ts already checks each request. This is the second lock, next to the data itself.
 * `cache` makes one page load ask the backend once, however many components call it.
 */
export const requireAdmin = cache(async (): Promise<User> => {
  const state = await getAdminAccess((await headers()).get("cookie"));
  if (state.access === "guest") redirect("/login?next=/admin");
  if (state.access === "customer") notFound();
  if (state.access !== "open") redirect("/admin/verify");
  return state.user;
});
