import type { Metadata } from "next";
import Link from "next/link";
import { DetailsForm } from "@/components/account/details-form";
import { PhotoStack } from "@/components/three-d/photo-stack";
import { registerPhotos } from "@/content/account";
import { requireCustomer } from "@/lib/server/session";

export const metadata: Metadata = { title: "Your details", robots: { index: false } };

export default async function DetailsPage() {
  const customer = await requireCustomer("/account/details");
  const { address } = customer;
  return (
    <div className="mt-12 grid gap-x-16 gap-y-14 lg:mt-16 lg:grid-cols-12">
      <div className="max-w-xl lg:col-span-6">
        <h1 className="display-1">Your details</h1>
        <dl className="my-10 grid gap-y-5">
          <div>
            <dt className="text-muted">Email</dt>
            <dd className="break-words">{customer.email}{customer.emailVerified ? "" : " (not confirmed yet)"}</dd>
          </div>
          {address && (
            <div>
              <dt className="text-muted">Last delivery address</dt>
              <dd className="break-words">{[address.name, address.line1, address.line2, address.city, address.state, address.pincode].filter(Boolean).join(", ")}</dd>
            </div>
          )}
        </dl>
        <DetailsForm name={customer.name} phone={customer.phone ?? ""} agreed={customer.agreed} />
        <div className="border-line mt-12 space-y-3 border-t border-dashed pt-7">
          <p>To change your password, sign out and choose &quot;Forgot your password?&quot; on the sign-in page.</p>
          <p>To see, correct or delete what we hold about you, <Link href="/privacy" className="stitch-link" data-on="">read how to ask us</Link>.</p>
        </div>
      </div>
      <PhotoStack photos={registerPhotos} sizes="32vw" className="mx-auto w-full max-w-md self-start max-lg:hidden lg:col-span-5 lg:col-start-8" />
    </div>
  );
}
