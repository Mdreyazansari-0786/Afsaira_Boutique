import { TextLink } from "@/components/ui/text-link";
import { Section, SectionHeading } from "@/components/ui/section";
import { site } from "@/config/site";
import { intro } from "@/content/home";

export function BrandIntro() {
  return (
    <Section className="grid gap-x-column gap-y-12 lg:grid-cols-12">
      <SectionHeading title={intro.statement} effect="words" className="lg:col-span-9" />
      <div data-reveal className="lg:col-span-5 lg:col-start-8">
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
