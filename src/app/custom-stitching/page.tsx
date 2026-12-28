import { BookingForm } from "@/components/booking/booking-form";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { NextPage } from "@/components/layout/next-page";
import { PhotoFrame } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { PageHeading, Section, SectionHeading } from "@/components/ui/section";
import { bookingPage } from "@/content/booking";
import type { VisitType } from "@/lib/booking/slots";
import { garmentChoices } from "@/lib/enquiry/options";
import { pageMetadata } from "@/lib/page-metadata";
import { accountsAreOpen, bookingIsOpen, channels } from "@/lib/server/services";
import { getCustomer } from "@/lib/server/session";
import { showIdea } from "@/lib/server/showcase";
import { readSettings } from "@/lib/server/site-settings";

export const metadata = pageMetadata({
  title: "Custom Stitching",
  description: "Have an outfit made by AFSAIRA. Ask for an appointment at the store or at your home in Delhi NCR.",
  path: "/custom-stitching",
});

/** Checked on every visit, so booking can be opened or closed without a new build. */
export const dynamic = "force-dynamic";

export default async function CustomStitchingPage({ searchParams }: PageProps<"/custom-stitching">) {
  const { garment, for: wearer, idea, visit } = await searchParams;
  const open = bookingIsOpen();
  const [customer, store, hours, { areas }, chosen] = await Promise.all([
    getCustomer(), readSettings("store"), readSettings("booking"), readSettings("areas"), typeof idea === "string" ? showIdea(idea) : null,
  ]);
  const offered = (["store", "home"] satisfies VisitType[]).filter((type) => hours[type].open && (type === "store" || areas.length > 0));
  const { title, lead, closed, after, ideas } = bookingPage;
  return (
    <>
      <div className="wrap pt-28 pb-section">
        <Breadcrumbs trail={[{ label: title, href: "/custom-stitching" }]} />
        <header className="mt-8 mb-12 lg:mt-12 lg:mb-16">
          <PageHeading title={title} lead={lead} />
          {!open && <Notice className="mt-8">{closed}</Notice>}
          {offered.length === 0 && <Notice className="mt-8">We are not taking appointments at the moment. Please contact us directly.</Notice>}
          <noscript>
            <Notice className="mt-8 max-w-3xl">This form needs JavaScript. You can also reach us through the contact details at the foot of the page.</Notice>
          </noscript>
        </header>
        {offered.length > 0 && (
          <BookingForm
            open={open} accounts={accountsAreOpen()} updates={Boolean(channels().whatsapp)} offered={offered}
            store={{ address: store.address, hours: store.hours, map: store.map }} areas={areas.map((area) => area.name).join(", ")}
            garment={garmentChoices.find((id) => id === garment)} girl={wearer === "girl"} visit={offered.find((type) => type === visit)}
            idea={chosen && { id: chosen.id, caption: chosen.caption, picture: { src: chosen.picture.src, width: chosen.picture.width, height: chosen.picture.height } }}
            customer={customer && {
              name: customer.name, phone: customer.phone ?? "", email: customer.email,
              line1: customer.address?.line1 ?? "", line2: customer.address?.line2 ?? "", city: customer.address?.city ?? "", pincode: customer.address?.pincode ?? "",
            }}
          />
        )}
      </div>
      <Section tone="wine">
        <SectionHeading title={after.title} />
        <ol className="mt-head grid gap-x-column gap-y-14 sm:grid-cols-3">
          {after.steps.map(({ title, text, photo }, i) => (
            <li key={title} className={["", "sm:mt-16", "sm:mt-32"][i]}>
              <PhotoFrame photo={photo.image} position={photo.position} sizes="(min-width: 40rem) 30vw, 100vw" turn={i % 2 ? "right" : "left"} />
              <h3 className="display-3 mt-5">{title}</h3>
              <p className="text-muted mt-2 max-w-[38ch]">{text}</p>
            </li>
          ))}
        </ol>
      </Section>
      <NextPage title={ideas.title} href={ideas.href} photo={ideas.photo} />
    </>
  );
}
