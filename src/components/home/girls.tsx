import { PhotoFrame } from "@/components/ui/card";
import { Section, SectionHeading } from "@/components/ui/section";
import { TextLink } from "@/components/ui/text-link";
import { girls } from "@/content/home";

/** Shown with fabric, never with photographs of children. */
export function Girls() {
  return (
    <Section className="grid items-center gap-x-column gap-y-12 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <SectionHeading title={girls.title} />
        <p data-reveal className="lead mt-6 max-w-[40ch]">{girls.text}</p>
        <div data-reveal><TextLink href={girls.link.href} className="mt-5">{girls.link.label}</TextLink></div>
      </div>
      {/* Runs off the right edge of the page */}
      <div className="-mr-(--gutter) lg:col-span-8">
        <PhotoFrame photo={girls.photo.image} alt={girls.photo.alt} sizes="(min-width: 64rem) 66vw, 100vw" shape="aspect-4/3 lg:aspect-3/2" turn="right" drift />
      </div>
    </Section>
  );
}
