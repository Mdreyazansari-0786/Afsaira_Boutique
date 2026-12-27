import { Fragment } from "react";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { ButtonLink } from "@/components/ui/button";
import { PhotoFrame } from "@/components/ui/card";
import { Section, SectionHeading } from "@/components/ui/section";
import { TextLink } from "@/components/ui/text-link";
import { policyNav } from "@/config/navigation";
import type { Policy } from "@/content/policies";

const slugify = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** Turns [[details still to supply]] into visible markers. */
function Text({ children }: { children: string }) {
  return children.split(/\[\[(.+?)\]\]/).map((part, i) =>
    i % 2 ? (
      <mark key={i} className="text-accent border-b border-dashed bg-transparent font-medium">
        [To confirm: {part}]
      </mark>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

export function PolicyPage({ policy }: { policy: Policy }) {
  return (
    <>
      <article className="wrap pt-28 pb-section">
        <Breadcrumbs trail={[{ label: policy.title, href: policy.href }]} />
        <header className="mt-8 grid items-start gap-x-column gap-y-10 lg:mt-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <h1 className="display-2 max-w-[14ch] text-balance">{policy.title}</h1>
            <p className="mt-5 max-w-[56ch] lead">{policy.description}</p>
            {policy.effectiveFrom ? (
              <p className="text-muted mt-4">In force from {policy.effectiveFrom}.</p>
            ) : (
              <p role="note" className="border-gold mt-9 max-w-[64ch] border border-dashed px-6 py-5">
                <strong className="font-semibold">Draft, not in force.</strong> This page shows how we plan to work. Points
                marked &ldquo;To confirm&rdquo; are still being decided, and the text will be reviewed before online booking opens.
              </p>
            )}
          </div>
          <div className="lg:col-span-4 lg:col-start-9">
            <PhotoFrame photo={policy.photo.image} position={policy.photo.position} sizes="(min-width: 64rem) 30vw, 100vw" shape="aspect-3/2 lg:aspect-4/5" turn="right" />
          </div>
        </header>
        <div className="mt-head grid gap-x-column gap-y-12 lg:grid-cols-12">
          <nav aria-label="On this page" className="lg:sticky lg:top-28 lg:col-span-4 lg:self-start">
            <h2 className="text-xl">On this page</h2>
            <ol className="mt-3">
              {policy.sections.map((section) => (
                <li key={section.title}>
                  <a href={`#${slugify(section.title)}`} className="group text-muted inline-flex min-h-9 items-center">
                    <span className="stitch-link">{section.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <div className="space-y-12 lg:col-span-7 lg:col-start-6">
            {policy.sections.map((section) => (
              <section key={section.title} id={slugify(section.title)} className="space-y-4">
                <h2 className="display-3">{section.title}</h2>
                {section.text?.map((p) => <p key={p} className="max-w-[66ch]"><Text>{p}</Text></p>)}
                {section.list && (
                  <ul className="marker:text-gold max-w-[64ch] list-disc space-y-2 pl-5">
                    {section.list.map((item) => <li key={item}><Text>{item}</Text></li>)}
                  </ul>
                )}
                {section.after?.map((p) => <p key={p} className="max-w-[66ch]"><Text>{p}</Text></p>)}
              </section>
            ))}
          </div>
        </div>
      </article>
      <Section tone="burgundy" space="band" className="grid gap-x-column gap-y-12 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <SectionHeading title="Something unclear?" />
          <p className="text-muted lead mt-4 max-w-[40ch]">Ask us before you order. We would rather explain it twice.</p>
          <ButtonLink href="/contact" className="mt-7">Contact us</ButtonLink>
        </div>
        <nav aria-label="Other policies" className="lg:col-span-5 lg:col-start-8">
          <h2 className="display-3">Other policies</h2>
          <ul className="mt-4">
            {policyNav.filter((link) => link.href !== policy.href).map((link) => (
              <li key={link.href} className="border-line border-t border-dashed py-1.5"><TextLink href={link.href}>{link.label}</TextLink></li>
            ))}
          </ul>
        </nav>
      </Section>
    </>
  );
}
