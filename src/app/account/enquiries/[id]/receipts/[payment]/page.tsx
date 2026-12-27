import type { Metadata } from "next";
import { notFound } from "next/navigation";
import embroidery from "@/assets/photos/embroidery.webp";
import fabricStack from "@/assets/photos/fabric-stack.webp";
import silkPaisley from "@/assets/photos/silk-paisley.webp";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { Receipt } from "@/components/orders/receipt";
import { PhotoStack } from "@/components/three-d/photo-stack";
import { getReceipt } from "@/lib/server/receipts";
import { requireCustomer } from "@/lib/server/session";

export const metadata: Metadata = { title: "Receipt", robots: { index: false } };

export default async function ReceiptPage({ params }: PageProps<"/account/enquiries/[id]/receipts/[payment]">) {
  const { id, payment } = await params;
  const customer = await requireCustomer(`/account/enquiries/${id}/receipts/${payment}`);
  const receipt = await getReceipt(id, payment, customer);
  if (!receipt) notFound();
  return (
    <>
      <Breadcrumbs listed={false} trail={[{ label: "My Account", href: "/account" }, { label: receipt.reference, href: `/account/enquiries/${id}` }, { label: "Receipt", href: `/account/enquiries/${id}/receipts/${payment}` }]} className="mt-6" />
      <div className="mt-10 grid items-center gap-x-16 gap-y-14 lg:grid-cols-12">
        <div className="lg:col-span-6"><Receipt receipt={receipt} /></div>
        <div data-print="no" className="max-lg:hidden lg:col-span-5 lg:col-start-8">
          <PhotoStack photos={[{ image: silkPaisley }, { image: embroidery }, { image: fabricStack }]} sizes="28vw" className="mx-auto w-full max-w-sm" />
        </div>
      </div>
    </>
  );
}
