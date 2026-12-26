import Image from "next/image";
import Link from "next/link";
import { StitchingCta } from "@/components/layout/stitching-cta";
import { Emblem } from "@/components/three-d/emblem";
import { TextLink } from "@/components/ui/button-link";
import { site } from "@/config/site";
import { garmentPhotos } from "@/content/garment-photos";
import { garments, type GarmentId } from "@/content/garments";
import { categories } from "@/content/home";
import { about } from "@/content/pages";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata({
  title: "About",
  description: about.lead,
  path: "/about",
});

export default function AboutPage() {
  return (
    <>
      <header className="wrap grid items-center gap-x-12 gap-y-12 pt-32 pb-20 lg:min-h-svh lg:grid-cols-12 lg:pt-28 lg:pb-16">
        <div className="lg:col-span-7">
          <h1 className="display-1">{about.title}</h1>
          <p className="mt-7 max-w-[44ch] lg:text-lg">{about.lead}</p>
        </div>
        <div data-tilt="deep" className="mx-auto w-4/5 max-w-md lg:col-span-5 lg:w-full lg:max-w-none">
          <Emblem width={560} alt={`${site.fullName} emblem`} eager />
        </div>
      </header>

      <section className="on-burgundy">
        <div className="wrap grid gap-x-12 gap-y-12 py-24 lg:grid-cols-12 lg:py-40">
          <h2 data-words className="display-2 lg:col-span-10">{about.statement}</h2>
          <div data-reveal className="text-muted space-y-5 lg:col-span-5 lg:col-start-8 lg:text-lg">
            {about.text.map((p) => <p key={p}>{p}</p>)}
          </div>
        </div>
      </section>

      <section className="wrap py-20 lg:py-36">
        <h2 data-lines className="display-2">{about.peopleTitle}</h2>
        <ul className="mt-12 grid gap-x-12 gap-y-16 sm:grid-cols-2 lg:mt-16 lg:gap-x-20">
          {site.people.map((person) => (
            <li key={person.name} data-reveal>
              {/* Swap for a portrait when one is supplied */}
              <div className="border-gold text-accent relative grid aspect-4/5 place-items-center border border-dashed">
                <span aria-hidden="true" className="font-serif text-[clamp(8rem,22vw,18rem)] leading-none">{person.name[0]}</span>
                <span className="placeholder-tag text-muted absolute bottom-5 left-5">Portrait to be added</span>
              </div>
              <h3 className="display-3 mt-5">{person.name}</h3>
              <p className="text-muted mt-1">{person.role}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-line border-t border-dashed">
        <div className="wrap py-20 lg:py-32">
          <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-4">
            <h2 data-lines className="display-2">{about.makesTitle}</h2>
            <div className="flex flex-wrap gap-x-8">
              <TextLink href="/collections/women">Women&apos;s Collection</TextLink>
              <TextLink href="/collections/girls">Girls&apos; Collection</TextLink>
            </div>
          </div>
          <ul className="mt-12 grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4 lg:grid-cols-7">
            {(Object.keys(garments) as GarmentId[]).map((id) => (
              <li key={id} className="text-center">
                <div data-turn="left">
                  <div data-tilt="card" className="aspect-3/4 overflow-hidden">
                    <Image src={garmentPhotos[id].image} alt="" fill sizes="(min-width: 64rem) 13vw, 45vw" className="object-cover" style={{ objectPosition: garmentPhotos[id].position }} />
                  </div>
                </div>
                <p className="mt-3 font-serif text-xl">{garments[id].name}</p>
              </li>
            ))}
          </ul>
          <p className="text-muted mt-10 text-[0.9375rem]">{categories.note}</p>
        </div>
      </section>

      <section className="border-line border-t border-dashed">
        <div className="wrap grid gap-x-12 gap-y-4 py-16 lg:grid-cols-12 lg:py-24">
          <h2 data-lines className="display-3 lg:col-span-4">{about.place.title}</h2>
          <p data-reveal className="max-w-[46ch] lg:col-span-7 lg:col-start-6 lg:text-lg">
            {about.place.text}{" "}
            <Link href="/contact" className="stitch-link" data-on="">Contact us</Link>
          </p>
        </div>
      </section>
      <StitchingCta />
    </>
  );
}
