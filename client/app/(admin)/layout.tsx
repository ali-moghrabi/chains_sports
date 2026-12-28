import type { Metadata, Viewport } from "next";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s | Chains Sports admin" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#0d0c0a" };

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-svh bg-night text-chalk scheme-dark">{children}</div>
  );
}
