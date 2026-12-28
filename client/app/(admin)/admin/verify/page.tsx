import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SetupForm } from "@/components/admin/setup-form";
import { UnlockForm } from "@/components/admin/unlock-form";
import { getAdminAccess } from "@/lib/admin-access";
import { adminPath } from "@/lib/admin-path";

export const metadata: Metadata = { title: "Confirm it's you" };

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const { next } = await searchParams;
  const destination = adminPath([next].flat()[0]);
  const state = await getAdminAccess((await headers()).get("cookie"));
  if (state.access === "guest") redirect("/login?next=/admin");
  if (state.access === "customer") notFound();
  if (state.access === "open") redirect(destination);

  return (
    <div className="grid min-h-svh grid-rows-[auto_1fr] px-5 sm:px-8">
      <header className="flex h-20 items-center justify-between">
        <Link href="/" aria-label="Chains Sports, home" className="display py-2 text-xl">
          Chains<span className="text-brand"> Sports</span>
        </Link>
        <Link href="/" className="py-2 text-[15px] font-semibold text-dust transition-colors hover:text-chalk">
          Back to store
        </Link>
      </header>
      <main className="mx-auto grid w-full max-w-md content-center pt-6 pb-24">
        {state.access === "setup" ? <SetupForm next={destination} /> : <UnlockForm next={destination} />}
      </main>
    </div>
  );
}
