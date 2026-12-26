import { TextLink } from "@/components/ui/button-link";
import { site } from "@/config/site";
import { intro } from "@/content/home";

export function BrandIntro() {
  return (
    <section className="wrap grid gap-12 py-20 lg:grid-cols-12 lg:gap-x-10 lg:py-44">
      <h2 data-words className="display-2 lg:col-span-9">{intro.statement}</h2>
      <div data-reveal className="lg:col-span-5 lg:col-start-8">
        <p className="lg:text-lg">{intro.text}</p>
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
    </section>
  );
}
