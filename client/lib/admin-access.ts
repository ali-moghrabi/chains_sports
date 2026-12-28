import type { User } from "./auth-api";

/** Runs on the Next.js server only. setup and code: an admin who still has to use the authenticator app. */
export type AdminAccess =
  | { access: "guest" | "customer" }
  | { access: "setup" | "code" | "open"; user: User };

/** Asks the backend what the visitor with these cookies may do. Throws when it gives no clear answer. */
export async function getAdminAccess(cookie: string | null): Promise<AdminAccess> {
  const response = await fetch(`${process.env.API_URL ?? "http://localhost:4000"}/api/admin/access`, {
    headers: { cookie: cookie ?? "" },
    cache: "no-store",
    signal: AbortSignal.timeout(10_000),
  });
  if (response.status === 401) return { access: "guest" };
  if (response.status === 403) return { access: "customer" };
  if (!response.ok) throw new Error(`The backend answered ${response.status} to the admin check`);
  return response.json();
}
