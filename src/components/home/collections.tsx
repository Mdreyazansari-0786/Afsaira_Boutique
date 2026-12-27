import { PhotoCard } from "@/components/ui/card";
import { Section, SectionHeading } from "@/components/ui/section";
import { categories } from "@/content/home";

export function Collections() {
  return (
    <Section id="collections">
      <SectionHeading title={categories.title}>
        <p data-reveal className="text-muted max-w-[44ch]">{categories.note}</p>
      </SectionHeading>
      <div className="mt-head grid gap-x-8 gap-y-14 lg:grid-cols-12 lg:gap-y-20">
        {categories.items.map((item, i) => {
          const wide = item.shape === "wide";
          return (
            <div key={item.title} data-reveal className={wide ? "lg:col-span-7" : "lg:col-span-5"}>
              <PhotoCard
                title={item.title} text={item.text} href={item.href}
                photo={item.image} alt={item.alt} position={item.position} turn={i % 2 ? "right" : "left"} drift
                shape="aspect-4/5 sm:aspect-4/3 lg:aspect-auto lg:h-[min(46vw,42rem)]"
                sizes={wide ? "(min-width: 64rem) 58vw, 100vw" : "(min-width: 64rem) 42vw, 100vw"}
              />
            </div>
          );
        })}
      </div>
    </Section>
  );
}
