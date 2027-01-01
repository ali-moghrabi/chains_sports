import type { Metadata } from "next";
import { CurrencyForm } from "@/components/admin/currency/currency-form";
import { adminFetch } from "@/lib/admin-fetch";
import type { StoreCurrency } from "@/lib/currency-api";
import { requireAdmin } from "@/lib/require-admin";

export const metadata: Metadata = { title: "Currency" };

export default async function CurrencyPage() {
  await requireAdmin();
  return <CurrencyForm initial={await adminFetch<StoreCurrency>("/currency")} />;
}
