import { ButtonLink } from "@/components/ui/button";
import { Section, SectionHeading } from "@/components/ui/section";
import { stitchingCta } from "@/content/pages";

/** Closing invitation on inner pages. */
export function StitchingCta() {
  return (
    <Section tone="burgundy" space="band" className="flex flex-wrap items-end justify-between gap-x-column gap-y-8">
      <div>
        <SectionHeading title={stitchingCta.title} />
        <p className="text-muted mt-4 lead">{stitchingCta.text}</p>
      </div>
      <ButtonLink href={stitchingCta.link.href}>{stitchingCta.link.label}</ButtonLink>
    </Section>
  );
}
