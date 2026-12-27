import { Section, SectionHeading } from "@/components/ui/section";
import { reasons } from "@/content/home";

export function Reasons() {
  return (
    <Section>
      <SectionHeading title={reasons.title} />
      <ul className="mt-head grid gap-x-column sm:grid-cols-2">
        {reasons.items.map((item) => (
          <li key={item.title} data-reveal className="border-line border-t py-8 lg:py-10">
            <h3 className="display-3">{item.title}</h3>
            <p className="text-muted mt-3 max-w-[44ch]">{item.text}</p>
          </li>
        ))}
      </ul>
    </Section>
  );
}
