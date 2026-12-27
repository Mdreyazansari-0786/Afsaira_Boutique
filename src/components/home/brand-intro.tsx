import { PhotoFrame } from "@/components/ui/card";
import { Section, SectionHeading } from "@/components/ui/section";
import { TextLink } from "@/components/ui/text-link";
import { site } from "@/config/site";
import { intro } from "@/content/home";

export function BrandIntro() {
  return (
    <Section className="grid gap-x-column gap-y-head lg:grid-cols-12">
      <SectionHeading title={intro.statement} effect="words" className="lg:col-span-10" />
      <div className="lg:col-span-6">
        <PhotoFrame photo={intro.photo.image} alt={intro.photo.alt} position={intro.photo.position} sizes="(min-width: 64rem) 48vw, 100vw" turn="left" drift />
      </div>
      <div data-reveal className="lg:col-span-4 lg:col-start-8 lg:self-end">
        <p className="lead">{intro.text}</p>
        <dl className="mt-10 flex flex-wrap gap-x-14 gap-y-6">
          {site.people.map((person) => (
            <div key={person.name} className="flex flex-col-reverse">
              <dt className="text-muted">{person.role}</dt>
              <dd className="font-serif text-2xl">{person.name}</dd>
            </div>
          ))}
        </dl>
        <TextLink href="/about" className="mt-8">About AFSAIRA</TextLink>
      </div>
    </Section>
  );
}
