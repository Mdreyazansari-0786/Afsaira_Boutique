import type { Metadata } from "next";
import Link from "next/link";
import { TrialForm } from "@/components/admin/trial-form";
import { AdminPage, Empty } from "@/components/admin/ui";
import { Notice } from "@/components/ui/notice";
import { sampleProducts } from "@/content/sample-products";
import { listProducts } from "@/lib/api/admin";
import { requireStaff } from "@/lib/api/session";

export const metadata: Metadata = { title: "Try the shop" };

export default async function TrialPage() {
  await requireStaff("/admin/products/samples", "website");
  const taken = new Set((await listProducts()).filter((product) => product.trial).map((product) => product.name));
  // Girls' wear is shown as cloth only, so there is no piece to put on sale
  const samples = sampleProducts.filter((sample) => !sample.categories.includes("girls") && !taken.has(sample.name));
  return (
    <AdminPage title="Try the shop" lead={<p>Put sample pieces on sale at your own prices, and order one yourself as a customer would. <Link href="/admin/products" className="stitch-link" data-on="">Back to all products</Link></p>}>
      <Notice className="mt-8">These are stock photographs, not clothes that AFSAIRA has made. Delete the trial pieces before you invite real customers.</Notice>
      {samples.length ? <TrialForm samples={samples} /> : <Empty>Every sample is on sale already.</Empty>}
    </AdminPage>
  );
}
