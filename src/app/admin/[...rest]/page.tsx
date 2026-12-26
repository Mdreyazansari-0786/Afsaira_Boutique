import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/server/admin/staff";

export default async function UnknownAdminPage() {
  await requireStaff("/admin");
  notFound();
}
