import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { SplitPage } from "@/components/layout/split-page";
import { StitchingCta } from "@/components/layout/stitching-cta";
import { ButtonLink } from "@/components/ui/button";
import { PhotoFrame } from "@/components/ui/card";
import { QuestionForm } from "@/components/layout/question-form";
import { ContactList } from "@/components/ui/contact-list";
import { Notice } from "@/components/ui/notice";
import { Section, SectionHeading } from "@/components/ui/section";
import { TextLink } from "@/components/ui/text-link";
import { contact } from "@/content/pages";
import { pageMetadata } from "@/lib/page-metadata";
import { isOpen } from "@/lib/api/website";

export const metadata = pageMetadata({
  title: contact.title,
  description: "How to reach AFSAIRA, a form for your question, and answers to common ones.",
  path: "/contact",
});

export default async function ContactPage() {
  const { bookings } = await isOpen();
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

      <Section tone="blush" className="grid gap-x-column gap-y-12 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <SectionHeading title={contact.formTitle} />
          <div className="relative mt-9">
            {bookings ? <QuestionForm /> : <Notice>This form is not switched on yet, so nothing can be sent from here.</Notice>}
          </div>
        </div>
        <div className="max-lg:hidden lg:col-span-5 lg:col-start-8">
          <PhotoFrame photo={contact.formPhoto.image} alt={contact.formPhoto.alt} sizes="38vw" turn="right" />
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
