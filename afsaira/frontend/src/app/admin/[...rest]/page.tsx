import { notFound } from "next/navigation";
import { requireStaff } from "@/lib/api/session";

export default async function UnknownAdminPage() {
  await requireStaff("/admin");
  notFound();
}
