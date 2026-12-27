import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { SplitPage } from "@/components/layout/split-page";
import { StitchingCta } from "@/components/layout/stitching-cta";
import { ButtonLink } from "@/components/ui/button";
import { PhotoFrame } from "@/components/ui/card";
import { ContactList } from "@/components/ui/contact-list";
import { Section, SectionHeading } from "@/components/ui/section";
import { TextLink } from "@/components/ui/text-link";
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
      <SplitPage photo={contact.photo} detail={contact.detail}>
        <Breadcrumbs trail={[{ label: contact.title, href: "/contact" }]} />
        <div className="mt-10 lg:my-auto lg:py-10">
          <h1 className="display-1">{contact.title}</h1>
          <p className="lead mt-7 max-w-[38ch]">{contact.lead}</p>
          <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-3">
            <ButtonLink href={contact.formLink.href}>{contact.formLink.label}</ButtonLink>
            <TextLink href="/track-order">Track an order</TextLink>
          </div>
          <h2 className="display-3 mt-12">{contact.detailsTitle}</h2>
          <ContactList className="mt-5 max-w-md" />
        </div>
      </SplitPage>

      <Section tone="espresso" className="grid items-center gap-x-column gap-y-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <PhotoFrame photo={contact.tellPhoto.image} alt={contact.tellPhoto.alt} position={contact.tellPhoto.position} sizes="(min-width: 64rem) 38vw, 100vw" turn="left" />
        </div>
        <div className="lg:col-span-6 lg:col-start-7">
          <SectionHeading title={contact.tellTitle} />
          <ul className="border-line mt-9 border-b border-dashed">
            {contact.tell.map((item) => (
              <li key={item} className="lead border-line border-t border-dashed py-4">{item}</li>
            ))}
          </ul>
        </div>
      </Section>

      <Section className="grid gap-x-column gap-y-10 lg:grid-cols-12">
        <SectionHeading title={contact.questionsTitle} className="lg:sticky lg:top-32 lg:col-span-5 lg:self-start" />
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
