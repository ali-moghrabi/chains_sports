import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { loginPath } from "./store-path";

/**
 * Loads a signed-in customer's own data while a page renders on the Next.js server, with their
 * cookies. Guests go to the login page and come back to `page`. null: it doesn't exist, or it is
 * someone else's.
 */
export async function customerFetch<T>(path: string, page: string): Promise<T | null> {
  const response = await fetch(`${process.env.API_URL ?? "http://localhost:4000"}/api${path}`, {
    headers: { cookie: (await headers()).get("cookie") ?? "" },
    cache: "no-store",
    signal: AbortSignal.timeout(15_000),
  });
  if (response.status === 401) redirect(loginPath(page));
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`The backend answered ${response.status} to ${path}`);
  return response.json();
}
