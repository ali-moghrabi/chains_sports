import { revalidateTag } from "next/cache";
import { getAdminAccess } from "@/lib/admin-access";
import { CATALOG } from "@/lib/store-api";

/** The dashboard calls this after every change to products or categories. See lib/refresh-store.ts. */
export async function POST(request: Request) {
  const { access } = await getAdminAccess(request.headers.get("cookie"));
  if (access !== "open") return new Response(null, { status: 403 });
  // expire 0: the very next visitor gets the new version, never the old one once more.
  revalidateTag(CATALOG, { expire: 0 });
  return new Response(null, { status: 204 });
}
