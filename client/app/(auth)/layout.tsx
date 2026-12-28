import { AuthPhoto } from "@/components/auth/auth-photo";
import { GuestOnly } from "@/components/auth/guest-only";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="grid min-h-svh grid-rows-[auto_1fr] lg:grid-cols-2 lg:grid-rows-1">
      <GuestOnly />
      <AuthPhoto />
      <main className="grid justify-items-center px-5 pt-8 pb-12 sm:px-10 lg:items-center lg:py-12">
        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  );
}
