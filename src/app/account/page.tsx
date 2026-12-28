import Link from "next/link";
import { Suspense } from "react";
import { ButtonLink } from "@/components/ui/button";
import { LookupForm } from "@/components/account/lookup-form";
import { Opening } from "@/components/account/opening";
import { VerifyNotice } from "@/components/account/verify-notice";
import { PhotoStack } from "@/components/three-d/photo-stack";
import { beginPhotos } from "@/content/account";
import { Notice } from "@/components/ui/notice";
import { TextLink } from "@/components/ui/text-link";
import { Badge } from "@/components/ui/badge";
import { Shape, Waiting } from "@/components/ui/waiting";
import { PhotoFrame } from "@/components/ui/card";
import { Photo } from "@/components/ui/photo";
import { garmentPhotos } from "@/content/garment-photos";
import type { GarmentChoice } from "@/lib/enquiry/options";
import { formatDay, formatRupees, listEnquiries, type EnquirySummary } from "@/lib/server/orders";
import { requireCustomer } from "@/lib/server/session";
import { listShopOrders } from "@/lib/server/shop";

function EnquiryCard({ enquiry }: { enquiry: EnquirySummary }) {
  const photo = garmentPhotos[enquiry.garmentType as GarmentChoice] ?? garmentPhotos.other;
  const { state } = enquiry;
  return (
    <li className="group relative">
      <PhotoFrame photo={photo.image} position={photo.position} sizes="(min-width: 64rem) 24vw, (min-width: 40rem) 45vw, 90vw" shape="aspect-square sm:aspect-4/5">
        {state.needsAnswer && <Badge tone="solid" className="absolute bottom-0 left-0">Needs your answer</Badge>}
      </PhotoFrame>
      <h3 className="display-3 mt-5">
        <Link href={`/account/enquiries/${enquiry.id}`} className="after:absolute after:inset-0">{enquiry.garment}<Opening className="text-muted ml-3 font-sans text-base empty:hidden" /></Link>
      </h3>
      <p className="mt-1 font-medium">{state.label}</p>
      <p className="text-muted mt-1 caption">
        {enquiry.reference}{enquiry.sentAt && `, sent ${formatDay(enquiry.sentAt)}`}
      </p>
    </li>
  );
}

type ShopOrder = Awaited<ReturnType<typeof listShopOrders>>[number];
function OrderRow({ order }: { order: ShopOrder }) {
  const [first] = order.items;
  return (
    <li className="bag-line group relative">
      <div className="bg-studio relative aspect-3/4 overflow-hidden">{first && <Photo photo={first.picture} alt="" fill sizes="112px" className="object-cover" />}</div>
      <div>
        <h3 className="font-serif text-2xl leading-tight"><Link href={`/account/orders/${order.id}`} className="after:absolute after:inset-0">{order.name}<Opening className="text-muted ml-3 font-sans text-base empty:hidden" /></Link></h3>
        <p className="mt-1 font-medium">{order.label}</p>
        <p className="text-muted caption mt-1">{order.reference}{order.placedAt && `, ordered ${formatDay(order.placedAt)}`}</p>
      </div>
      <p className="text-right tabular-nums">{formatRupees(order.total)}</p>
    </li>
  );
}

/** Four cards where the enquiries will be. */
function EnquiriesShape() {
  return (
    <Waiting label="Loading your orders" className="mt-5">
      <Shape className="h-6 w-72 max-w-full" />
      <div className="mt-14 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:mt-20 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={i > 1 ? "max-sm:hidden" : ""}><Shape className="aspect-square sm:aspect-4/5" /><Shape className="mt-5 h-7 w-1/2" /><Shape className="mt-3 h-4 w-3/4" /></div>
        ))}
      </div>
    </Waiting>
  );
}

async function Enquiries({ uid }: { uid: string }) {
  const [enquiries, orders] = await Promise.all([listEnquiries(uid), listShopOrders(uid)]);
  const waiting = enquiries.filter((e) => e.state.needsAnswer).length;
  return (
    <>
      {enquiries.length > 0 && (
        <p className="mt-5 lead">
          {waiting === 0 ? "Nothing needs your answer right now." : waiting === 1 ? "One outfit is waiting for your answer." : `${waiting} outfits are waiting for your answer.`}
        </p>
      )}

      {orders.length > 0 && (
        <section className="mt-14 max-w-4xl lg:mt-20">
          <h2 className="display-2">From the shop</h2>
          <ul className="bag-lines mt-6">{orders.map((order) => <OrderRow key={order.id} order={order} />)}</ul>
        </section>
      )}

      {enquiries.length > 0 ? (
        <section className="mt-14 lg:mt-20">
          <h2 className="display-2 mb-head">Made for you</h2>
          <ul className="grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
            {enquiries.map((enquiry) => <EnquiryCard key={enquiry.id} enquiry={enquiry} />)}
          </ul>
          <p className="text-muted mt-10 caption">Sample photographs. Yours is made to your own design.</p>
          <ButtonLink href="/custom-stitching" className="mt-8">Book another appointment</ButtonLink>
        </section>
      ) : orders.length === 0 && (
        <section className="mt-12 grid items-center gap-x-16 gap-y-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="display-2">Nothing here yet</h2>
            <p className="mt-5 max-w-[46ch] lead">Your orders from the shop and everything we make for you will appear here.</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3"><ButtonLink href="/shop">Explore the shop</ButtonLink><TextLink href="/custom-stitching">Book custom stitching</TextLink></div>
          </div>
          <PhotoStack photos={beginPhotos} sizes="(min-width: 64rem) 28vw, 80vw" className="mx-auto w-full max-w-sm lg:col-span-5 lg:col-start-8" />
        </section>
      )}
    </>
  );
}

export default async function AccountPage() {
  // Checked before anything is sent, so that a visitor who is not signed in is sent on properly
  const customer = await requireCustomer("/account");
  const firstName = customer.name.trim().split(/\s+/)[0];

  return (
    <>
      <h1 className="display-1 mt-12 break-words lg:mt-16">{firstName ? `Hello, ${firstName}` : "Hello"}</h1>
      {(!customer.name || !customer.agreed) && (
        <Notice className="mt-8 max-w-2xl">Your account is almost ready. <TextLink href="/account/details">Add your name and confirm your details</TextLink></Notice>
      )}
      {!customer.emailVerified && <VerifyNotice email={customer.email} />}
      <Suspense fallback={<EnquiriesShape />}><Enquiries uid={customer.uid} /></Suspense>

      <section className="border-line mt-20 grid gap-x-16 gap-y-8 border-t pt-14 lg:mt-28 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 className="display-3">Booked without signing in?</h2>
          <p className="mt-3 max-w-[42ch]">Add it to your account with its reference and your mobile number.</p>
        </div>
        <div className="max-w-xl lg:col-span-6 lg:col-start-7"><LookupForm purpose="claim" /></div>
      </section>
    </>
  );
}
