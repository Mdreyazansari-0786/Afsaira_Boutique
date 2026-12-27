import { PhotoFrame } from "@/components/ui/card";
import { Section, SectionHeading } from "@/components/ui/section";
import { TextLink } from "@/components/ui/text-link";
import { sampleNote, women } from "@/content/home";

/** One large photograph, and a smaller one set lower beside it. */
export function Women() {
  return (
    <Section id="collections" className="grid gap-x-column gap-y-12 lg:grid-cols-12">
      <div className="lg:col-span-7">
        <PhotoFrame photo={women.large.image} alt={women.large.alt} position={women.large.position} sizes="(min-width: 64rem) 56vw, 100vw" shape="aspect-4/5" turn="left" drift />
      </div>
      <div className="flex flex-col gap-y-head lg:col-span-5 lg:justify-between lg:pt-head">
        <div>
          <SectionHeading title={women.title} />
          <p data-reveal className="lead mt-6 max-w-[42ch]">{women.text}</p>
          <div data-reveal><TextLink href={women.link.href} className="mt-5">{women.link.label}</TextLink></div>
        </div>
        <div className="ml-auto w-3/4">
          <PhotoFrame photo={women.small.image} alt={women.small.alt} position={women.small.position} sizes="(min-width: 64rem) 28vw, 72vw" turn="right" />
          <p className="text-muted caption mt-4">{sampleNote}</p>
        </div>
      </div>
    </Section>
  );
}
