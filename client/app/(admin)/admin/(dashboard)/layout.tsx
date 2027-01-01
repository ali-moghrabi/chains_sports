import { cookies } from "next/headers";
import { AdminArea } from "@/components/admin/admin-area";
import { SIDEBAR_COOKIE } from "@/components/admin/nav";
import { AdminSidebar } from "@/components/admin/sidebar";
import { ToastProvider } from "@/components/admin/toast";
import { requireAdmin } from "@/lib/require-admin";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const collapsed = (await cookies()).get(SIDEBAR_COOKIE)?.value === "collapsed";

  return (
    <div className="lg:flex">
      <AdminSidebar admin={{ name: admin.name, email: admin.email }} startCollapsed={collapsed} />
      <main className="min-w-0 flex-1 px-5 py-8 md:px-10 md:py-10">
        <ToastProvider>
          <AdminArea>{children}</AdminArea>
        </ToastProvider>
      </main>
    </div>
  );
}
