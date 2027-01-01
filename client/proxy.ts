import { type NextRequest, NextResponse } from "next/server";
import { getAdminAccess } from "@/lib/admin-access";
import { adminPath } from "@/lib/admin-path";
import { loginPath, storePath } from "@/lib/store-path";

const VERIFY = "/admin/verify";
/** The login cookie's name, set by the backend's auth.cookie.ts. */
const LOGIN_COOKIE = "chains_session";

/** Runs on the server before a page is sent, so nobody sees a page that isn't for them. */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/admin")) return guardAdmin(request);
  return pathname === "/login" || pathname === "/signup" ? guestsOnly(request) : customersOnly(request);
}

/**
 * Checkout and orders: guests log in first and then come back. This only looks whether there is a
 * login at all. The backend checks it as the page asks for its data.
 */
function customersOnly(request: NextRequest) {
  if (request.cookies.has(LOGIN_COOKIE)) return NextResponse.next();
  const { pathname, search } = request.nextUrl;
  return NextResponse.redirect(new URL(loginPath(pathname + search), request.url));
}

/** Login and sign-up: signed-in visitors go on to the page they asked for, or to the store. */
async function guestsOnly(request: NextRequest) {
  if (!request.cookies.has(LOGIN_COOKIE)) return NextResponse.next();

  let access;
  try {
    ({ access } = await getAdminAccess(request.headers.get("cookie")));
  } catch (error) {
    // Better to show the login page than to block it.
    console.error("Login check failed:", error);
    return NextResponse.next();
  }

  // The cookie can outlive its session. The backend then says guest, and they may log in again.
  if (access === "guest") return NextResponse.next();
  const next = request.nextUrl.searchParams.get("next");
  const store = storePath(next);
  const page = store === "/" && next && access !== "customer" ? adminPath(next) : store;
  return NextResponse.redirect(new URL(page, request.url));
}

/**
 * The front door of the dashboard. Every request under /admin stops here first, so a
 * page added later is protected even before it does anything itself.
 */
async function guardAdmin(request: NextRequest) {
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

export const config = { matcher: ["/admin", "/admin/:path*", "/login", "/signup", "/checkout", "/orders", "/orders/:path*"] };
