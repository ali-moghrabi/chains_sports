import { headers } from "next/headers";

/**
 * Loads dashboard data for a page while it renders on the Next.js server, with the
 * admin's own cookies: `await adminFetch<{ products: Product[] }>("/products")`.
 * With `{ missing: "null" }` it gives null for something that doesn't exist, instead of failing.
 */
export async function adminFetch<T>(path: string): Promise<T>;
export async function adminFetch<T>(path: string, options: { missing: "null" }): Promise<T | null>;
export async function adminFetch<T>(path: string, options?: { missing: "null" }): Promise<T | null> {
  const response = await fetch(`${process.env.API_URL ?? "http://localhost:4000"}/api/admin${path}`, {
    headers: { cookie: (await headers()).get("cookie") ?? "" },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (response.status === 404 && options) return null;
  if (!response.ok) throw new Error(`The backend answered ${response.status} to /admin${path}`);
  return response.json();
}
