import { PhotoCard } from "@/components/ui/card";
import { Section, SectionHeading } from "@/components/ui/section";
import { craft } from "@/content/home";

const heights = ["", "sm:mt-section", "sm:mt-band"];

export function Craft() {
  return (
    <Section>
      <SectionHeading title={craft.title}>
        <p data-reveal className="lead max-w-[34ch]">{craft.text}</p>
      </SectionHeading>
      <ol className="mt-head grid gap-x-8 gap-y-14 sm:grid-cols-3 lg:gap-x-column">
        {craft.items.map((item, i) => (
          <li key={item.title} className={heights[i]}>
            <PhotoCard title={item.title} text={item.text} photo={item.image} alt={item.alt} sizes="(min-width: 40rem) 30vw, 100vw" turn={i === 2 ? "right" : "left"} drift />
          </li>
        ))}
      </ol>
    </Section>
  );
}
