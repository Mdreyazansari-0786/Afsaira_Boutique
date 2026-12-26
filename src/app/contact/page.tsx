import { StitchingCta } from "@/components/layout/stitching-cta";
import { TextLink } from "@/components/ui/button-link";
import { ContactList } from "@/components/ui/contact-list";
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
      <div className="wrap pt-36 pb-20 lg:pt-44 lg:pb-28">
        <h1 className="display-1">{contact.title}</h1>
        <p className="mt-6 max-w-[46ch] lg:text-lg">{contact.lead}</p>
        <div className="mt-14 grid gap-x-12 gap-y-14 lg:mt-20 lg:grid-cols-12">
          <section className="lg:col-span-5">
            <h2 className="display-3">{contact.detailsTitle}</h2>
            <ContactList className="mt-6 lg:text-lg" />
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

      <section className="border-line border-t border-dashed">
        <div className="wrap grid gap-x-12 gap-y-10 py-20 lg:grid-cols-12 lg:py-32">
          <h2 data-lines className="display-2 lg:col-span-5">{contact.questionsTitle}</h2>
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
        </div>
      </section>
      <StitchingCta />
    </>
  );
}
