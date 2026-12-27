import Image from "next/image";
import { PhotoCard } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section";
import { occasions } from "@/content/home";

/** A photograph across the whole width that opens out while scrolling, then two set at different heights. */
export function Occasions() {
  return (
    <section className="on-espresso overflow-x-clip">
      <div className="relative">
        <div data-unveil className="relative aspect-4/5 max-h-[92svh] w-full overflow-hidden sm:aspect-3/2 lg:aspect-auto lg:h-svh">
          <div data-parallax className="absolute inset-x-0 -inset-y-[7%]">
            <Image src={occasions.photo.image} alt={occasions.photo.alt} fill sizes="100vw" className="object-cover" style={{ objectPosition: occasions.photo.position }} />
          </div>
        </div>
        <div className="wrap pt-10 lg:absolute lg:inset-x-0 lg:bottom-0 lg:pb-band">
          <SectionHeading title={occasions.title} className="lg:max-w-[9em]" />
          <p data-reveal className="lead mt-6 max-w-[40ch]">{occasions.text}</p>
        </div>
      </div>
      <ul className="wrap grid gap-x-column gap-y-14 py-section sm:grid-cols-2 lg:grid-cols-12">
        {occasions.items.map((item, i) => (
          <li key={item.title} className={i ? "sm:mt-section lg:col-span-6 lg:col-start-7" : "lg:col-span-5"}>
            <PhotoCard
              title={item.title} text={item.text} href={item.href} photo={item.image} alt={item.alt} position={item.position}
              sizes="(min-width: 64rem) 46vw, (min-width: 40rem) 48vw, 100vw" turn={i ? "right" : "left"} drift
            />
          </li>
        ))}
      </ul>
    </section>
  );
}
