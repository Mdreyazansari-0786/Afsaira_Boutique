import { TextLink } from "@/components/ui/text-link";
import { StitchingCta } from "@/components/layout/stitching-cta";
import { ContactList } from "@/components/ui/contact-list";
import { PageHeading, Section, SectionHeading } from "@/components/ui/section";
import { contact } from "@/content/pages";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata({
  title: contact.title,
  description: "How to reach AFSAIRA about custom stitching, and answers to common questions.",
  path: "/contact",
});

export default function ContactPage() {
  return (
    <>
      <div className="wrap pt-page pb-section">
        <PageHeading title={contact.title} lead={contact.lead} />
        <div className="mt-head grid gap-x-column gap-y-14 lg:grid-cols-12">
          <section className="lg:col-span-5">
            <h2 className="display-3">{contact.detailsTitle}</h2>
            <ContactList className="mt-6 lead" />
            <TextLink href={contact.formLink.href} className="mt-7">{contact.formLink.label}</TextLink>
          </section>
          <section className="lg:col-span-6 lg:col-start-7">
            <h2 className="display-3">{contact.tellTitle}</h2>
            <ul className="mt-6">
              {contact.tell.map((item) => (
                <li key={item} className="border-line border-t border-dashed py-3.5">{item}</li>
              ))}
            </ul>
          </section>
        </div>
      </div>

      <Section seam className="grid gap-x-column gap-y-10 lg:grid-cols-12">
        <SectionHeading title={contact.questionsTitle} className="lg:col-span-5" />
        <div className="lg:col-span-6 lg:col-start-7">
          {contact.questions.map(({ q, a }) => (
            <details key={q} className="faq border-line border-b">
              <summary className="flex cursor-pointer items-center justify-between gap-6 py-5">
                <span className="display-3">{q}</span>
                <span aria-hidden="true" className="faq-mark relative size-4 shrink-0" />
              </summary>
              <p className="text-muted max-w-[56ch] pb-7">{a}</p>
            </details>
          ))}
        </div>
      </Section>
      <StitchingCta />
    </>
  );
}
