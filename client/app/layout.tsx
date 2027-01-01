import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { AuthProvider } from "@/components/auth/auth-provider";
import "./globals.css";

const archivo = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--font-archivo",
});

export const metadata: Metadata = {
  title: { default: "Chains Sports", template: "%s | Chains Sports" },
  description: "Gymnastics gear, delivered to all of Lebanon. Pay cash on delivery.",
};

export const viewport: Viewport = { themeColor: "#0b0b0b" };

/** Only what every page shares. The store's layout is in (root), login and sign-up's in (auth). */
export default function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={archivo.variable}>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
