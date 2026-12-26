import Image from "next/image";
import Link from "next/link";
import { LookupForm } from "@/components/account/lookup-form";
import { Opening } from "@/components/account/opening";
import { VerifyNotice } from "@/components/account/verify-notice";
import { PhotoStack } from "@/components/three-d/photo-stack";
import { ButtonLink } from "@/components/ui/button-link";
import { signInPhotos } from "@/content/account";
import { garmentPhotos } from "@/content/garment-photos";
import type { GarmentChoice } from "@/lib/enquiry/options";
import { formatDay, listEnquiries, type EnquirySummary } from "@/lib/server/orders";
import { requireCustomer } from "@/lib/server/session";

function EnquiryCard({ enquiry }: { enquiry: EnquirySummary }) {
  const photo = garmentPhotos[enquiry.garmentType as GarmentChoice] ?? garmentPhotos.other;
  const { state } = enquiry;
  return (
    <li className="group relative">
      <div data-tilt="card" className="aspect-4/5 overflow-hidden">
        <Image src={photo.image} alt="" fill sizes="(min-width: 64rem) 24vw, (min-width: 40rem) 45vw, 90vw" className="object-cover" style={{ objectPosition: photo.position }} />
        {state.needsAnswer && <span className="on-burgundy absolute bottom-0 left-0 px-4 py-2.5 font-medium">Needs your answer</span>}
      </div>
      <h3 className="display-3 mt-5">
        <Link href={`/account/enquiries/${enquiry.id}`} className="after:absolute after:inset-0">{enquiry.garment}<Opening className="text-muted ml-3 font-sans text-base empty:hidden" /></Link>
      </h3>
      <p className="mt-1 font-medium">{state.label}</p>
      <p className="text-muted mt-1 text-[0.9375rem]">
        {enquiry.reference}{enquiry.sentAt && `, sent ${formatDay(enquiry.sentAt)}`}
      </p>
    </li>
  );
}

export default async function AccountPage() {
  const customer = await requireCustomer("/account");
  const enquiries = await listEnquiries(customer.uid);
  const waiting = enquiries.filter((e) => e.state.needsAnswer).length;
  const firstName = customer.name.trim().split(/\s+/)[0];

  return (
    <>
      <h1 className="display-1 mt-12 break-words lg:mt-16">{firstName ? `Hello, ${firstName}` : "Hello"}</h1>
      {enquiries.length > 0 && (
        <p className="mt-5 lg:text-lg">
          {waiting === 0 ? "Nothing needs your answer right now." : waiting === 1 ? "One quotation is waiting for your answer." : `${waiting} quotations are waiting for your answer.`}
        </p>
      )}
      {!customer.emailVerified && <VerifyNotice email={customer.email} />}

      {enquiries.length > 0 ? (
        <section className="mt-14 lg:mt-20">
          <h2 className="sr-only">Enquiries and orders</h2>
          <ul className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
            {enquiries.map((enquiry) => <EnquiryCard key={enquiry.id} enquiry={enquiry} />)}
          </ul>
          <p className="text-muted mt-10 text-[0.9375rem]">Sample photographs. Yours is made to your own design.</p>
          <ButtonLink href="/custom-stitching" className="mt-8">Start another outfit</ButtonLink>
        </section>
      ) : (
        <section className="mt-12 grid items-center gap-x-16 gap-y-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="display-2">No enquiries yet</h2>
            <p className="mt-5 max-w-[46ch] lg:text-lg">Tell us what you would like made. Your quotation and every step after it will appear here.</p>
            <ButtonLink href="/custom-stitching" className="mt-8">Start an outfit</ButtonLink>
          </div>
          <PhotoStack photos={signInPhotos} sizes="(min-width: 64rem) 28vw, 80vw" className="mx-auto w-full max-w-sm lg:col-span-5 lg:col-start-8" />
        </section>
      )}

      <section className="border-line mt-20 grid gap-x-16 gap-y-8 border-t border-dashed pt-14 lg:mt-28 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="display-3">Sent one without signing in?</h2>
          <p className="mt-3 max-w-[42ch]">Add it here with its reference and your mobile number.</p>
        </div>
        <div className="max-w-xl lg:col-span-6 lg:col-start-7"><LookupForm purpose="claim" /></div>
      </section>
    </>
  );
}
