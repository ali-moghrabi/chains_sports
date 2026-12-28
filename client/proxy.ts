import { type NextRequest, NextResponse } from "next/server";
import { getAdminAccess } from "@/lib/admin-access";

const VERIFY = "/admin/verify";

/**
 * The front door of the dashboard. Every request under /admin stops here first, so a
 * page added later is protected even before it does anything itself.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const go = (path: string) => {
    const url = new URL(path, request.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  };

  let access;
  try {
    ({ access } = await getAdminAccess(request.headers.get("cookie")));
  } catch (error) {
    console.error("Admin check failed:", error);
    return new NextResponse("The dashboard can't reach the store's server. Check that the backend is running, then reload.", {
      status: 503,
    });
  }

  if (access === "guest") return go("/login");
  // Customers see the same "not found" page as for any address that doesn't exist.
  if (access === "customer") return NextResponse.rewrite(new URL("/_not-found", request.url), { status: 404 });
  if (access !== "open" && pathname !== VERIFY) return go(VERIFY);
  return NextResponse.next();
}

export const config = { matcher: ["/admin", "/admin/:path*"] };
