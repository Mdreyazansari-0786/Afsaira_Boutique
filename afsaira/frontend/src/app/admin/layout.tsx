import type { Metadata } from "next";
import { AdminNav } from "@/components/admin/admin-nav";
import { navFor } from "@/shared/admin/areas";
import { identify } from "@/lib/api/session";

export const metadata: Metadata = { title: { default: "Admin", template: "%s | AFSAIRA admin" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Only the frame, and without a menu for anyone who is not staff. Each page checks for itself who is asking and what they may see. */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const { staff } = await identify();
  const main = <main id="main" tabIndex={-1} className="min-w-0 outline-none">{children}</main>;
  if (!staff) return main;
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[13.5rem_1fr] xl:grid-cols-[15.5rem_1fr]">
      <AdminNav alerts={staff.alerts} groups={navFor(staff)} name={staff.name} role={staff.role === "owner" ? "Owner" : "Staff"} />
      {main}
    </div>
  );
}
