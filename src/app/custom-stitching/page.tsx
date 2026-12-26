import { StitchingForm } from "@/components/stitching/stitching-form";
import { ContactList } from "@/components/ui/contact-list";
import { stitchingPage } from "@/content/stitching-form";
import { garmentChoices } from "@/lib/enquiry/options";
import { pageMetadata } from "@/lib/page-metadata";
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
  const { garment } = await searchParams;
  const open = bookingIsOpen();
  const customer = await getCustomer();
  return (
    <div className="wrap pt-32 pb-24 lg:pt-40 lg:pb-36">
      <header className="mb-10 lg:mb-14">
        <h1 className="display-1">{stitchingPage.title}</h1>
        <p className="mt-5 max-w-[48ch] lg:text-lg">{stitchingPage.lead}</p>
        {!open && (
          <div className="note mt-8 max-w-3xl">
            <p>{stitchingPage.closed}</p>
          </div>
        )}
        <noscript>
          <p className="note mt-8 max-w-3xl">This form needs JavaScript. You can also reach us directly.</p>
          <ContactList className="mt-6 max-w-md" />
        </noscript>
      </header>
      <StitchingForm
        open={open}
        garment={garmentChoices.find((id) => id === garment)}
        accounts={accountsAreOpen()}
        updates={Boolean(channels().whatsapp)}
        customer={customer && { name: customer.name, phone: customer.phone ?? "", email: customer.email }}
      />
    </div>
  );
}
