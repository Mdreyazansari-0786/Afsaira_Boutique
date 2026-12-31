import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { TrialForm } from "@/components/admin/trial-form";
import { AdminPage } from "@/components/admin/ui";
import { Notice } from "@/components/ui/notice";
import { sampleProducts } from "@/content/sample-products";
import { listProducts, paymentsMode, readSettings } from "@/lib/api/admin";
import { may, requireStaff } from "@/lib/api/session";

export const metadata: Metadata = { title: "Put a sample on sale" };

/** The short way from a sample in the shop to an order for it: a price, sizes, and the shop open. */
export default async function OneSamplePage({ params }: PageProps<"/admin/products/samples/[id]">) {
  const { id } = await params;
  const sample = sampleProducts.find((each) => each.id === id && !each.categories.includes("girls"));
  if (!sample) notFound();
  const staff = await requireStaff(`/admin/products/samples/${id}`, "website");
  const [products, { saved: _saved, ...shop }, payments] = await Promise.all([listProducts(), readSettings("shop"), paymentsMode()]);
  const there = products.find((product) => product.trial && product.name === sample.name);
  if (there) redirect(`/admin/products/${there.id}`);
  const closed = !shop.open || (!shop.cod && payments === "off");
  return (
    <AdminPage title={sample.name} lead={<p>Give this piece a price and put it on sale. Then order it as a customer would. <Link href="/admin/products/samples" className="stitch-link" data-on="">Price several pieces</Link></p>}>
      <Notice className="mt-8">This is a stock photograph, not something AFSAIRA has made. Delete the piece before you invite real customers.</Notice>
      {closed && !may(staff, "owner") && <Notice className="mt-5">Nobody can order yet. Ask the owner to open the shop under Settings.</Notice>}
      <TrialForm samples={[sample]} one={{ page: `/product/${sample.slug}`, shop: closed && may(staff, "owner") ? shop : null }} />
    </AdminPage>
  );
}
