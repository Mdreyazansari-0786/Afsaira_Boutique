import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { NextPage } from "@/components/layout/next-page";
import { StitchingForm } from "@/components/stitching/stitching-form";
import { ContactList } from "@/components/ui/contact-list";
import { Notice } from "@/components/ui/notice";
import { PhotoFrame } from "@/components/ui/card";
import { PageHeading, Section, SectionHeading } from "@/components/ui/section";
import { stitchingPage } from "@/content/stitching-form";
import { garmentChoices } from "@/lib/enquiry/options";
import { pageMetadata } from "@/lib/page-metadata";
import { listMeasurements } from "@/lib/server/measurements";
import { formatDay } from "@/lib/server/orders";
import { logFailure } from "@/lib/server/request";
import { accountsAreOpen, bookingIsOpen, channels } from "@/lib/server/services";
import { getCustomer } from "@/lib/server/session";

export const metadata = pageMetadata({
  title: "Custom Stitching",
  description: "Tell AFSAIRA what you would like made: the garment, fabric, occasion and measurements. We reply with a quotation.",
  path: "/custom-stitching",
});

/** Checked on every visit, so booking can be opened or closed without a new build. */
export const dynamic = "force-dynamic";

export default async function CustomStitchingPage({ searchParams }: PageProps<"/custom-stitching">) {
  const { garment, for: wearer } = await searchParams;
  const open = bookingIsOpen();
  const customer = await getCustomer();
  // A nice extra: the form works without them
  const saved = customer
    ? await listMeasurements(customer.uid).catch((error: unknown) => (logFailure("Saved measurements not read", error), []))
    : [];
  const { after, afterTitle, afterPhotos, afterWords, ideas } = stitchingPage;
  return (
    <>
      <div className="wrap pt-28 pb-section">
        <Breadcrumbs trail={[{ label: "Custom Stitching", href: "/custom-stitching" }]} />
        <header className="mt-8 mb-10 lg:mt-12 lg:mb-14">
          <PageHeading title={stitchingPage.title} lead={stitchingPage.lead} />
          {!open && <Notice className="mt-8">{stitchingPage.closed}</Notice>}
          <noscript>
            <Notice className="mt-8 max-w-3xl">This form needs JavaScript. You can also reach us directly.</Notice>
            <ContactList className="mt-6 max-w-md" />
          </noscript>
        </header>
        <StitchingForm
          open={open}
          garment={garmentChoices.find((id) => id === garment)}
          girl={wearer === "girl"}
          accounts={accountsAreOpen()}
          updates={Boolean(channels().whatsapp)}
          customer={customer && {
            name: customer.name, phone: customer.phone ?? "", email: customer.email,
            line1: customer.address?.line1 ?? "", line2: customer.address?.line2 ?? "", city: customer.address?.city ?? "",
            state: customer.address?.state ?? "", pincode: customer.address?.pincode ?? "",
          }}
          saved={saved.map(({ id, garment, wearer, unit, values, byUs, at }) => ({ id, garment, wearer, unit, values, byUs, day: formatDay(at) }))}
        />
      </div>
      <Section tone="aubergine">
        <SectionHeading title={afterTitle} />
        <ol className="mt-head grid gap-x-column gap-y-14 sm:grid-cols-3">
          {afterPhotos.map((photo, i) => (
            <li key={i} className={["", "sm:mt-16", "sm:mt-32"][i]}>
              <PhotoFrame photo={photo.image} position={photo.position} sizes="(min-width: 40rem) 30vw, 100vw" turn={i % 2 ? "right" : "left"} />
              <h3 className="display-3 mt-5">{afterWords[i]}</h3>
              <p className="text-muted mt-2 max-w-[38ch]">{after[i]}</p>
            </li>
          ))}
        </ol>
      </Section>
      <NextPage title={ideas.title} href={ideas.href} photo={ideas.photo} />
    </>
  );
}
