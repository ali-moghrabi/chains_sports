import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ADMIN_LINKS } from "@/components/admin/nav";
import { requireAdmin } from "@/lib/require-admin";

type Props = { params: Promise<{ section?: string[] }> };

const find = async ({ params }: Props) => {
  const href = ["/admin", ...((await params).section ?? [])].join("/");
  return ADMIN_LINKS.find((link) => link.href === href);
};

export const generateMetadata = async (props: Props): Promise<Metadata> => ({
  title: (await find(props))?.label,
});

/**
 * Stands in for every sidebar page that isn't built yet. A real page, such as
 * (dashboard)/products/page.tsx, takes over its address by itself.
 */
export default async function PlaceholderPage(props: Props) {
  await requireAdmin();
  const link = await find(props);
  if (!link) notFound();

  return (
    <>
      <h1 className="display text-3xl md:text-4xl">{link.label}</h1>
      <p className="mt-4 text-dust">This page isn’t built yet.</p>
    </>
  );
}
