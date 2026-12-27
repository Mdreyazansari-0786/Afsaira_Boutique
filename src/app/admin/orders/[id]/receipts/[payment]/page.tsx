import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Receipt } from "@/components/orders/receipt";
import { requireStaff } from "@/lib/server/admin/staff";
import { getReceipt } from "@/lib/server/receipts";

export const metadata: Metadata = { title: "Receipt" };

export default async function StaffReceiptPage({ params }: PageProps<"/admin/orders/[id]/receipts/[payment]">) {
  const { id, payment } = await params;
  await requireStaff(`/admin/orders/${id}/receipts/${payment}`, "money");
  const receipt = await getReceipt(id, payment, null);
  if (!receipt) notFound();
  return (
    <div className="px-5 pt-8 pb-24 sm:px-8 lg:px-12 lg:pt-12">
      <Link href={`/admin/orders/${id}`} data-print="no" className="inline-flex min-h-11 items-center font-medium"><span className="stitch-link" data-on="">Back to the order</span></Link>
      <div className="mt-6"><Receipt receipt={receipt} /></div>
    </div>
  );
}
