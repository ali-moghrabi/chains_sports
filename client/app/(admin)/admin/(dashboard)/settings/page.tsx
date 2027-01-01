import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/settings/settings-form";
import { adminFetch } from "@/lib/admin-fetch";
import { requireAdmin } from "@/lib/require-admin";
import type { SettingsPage as Data } from "@/lib/settings-api";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  await requireAdmin();
  return <SettingsForm {...await adminFetch<Data>("/settings")} />;
}
