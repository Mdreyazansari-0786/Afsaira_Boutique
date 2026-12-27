import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { TextLink } from "@/components/ui/text-link";
import { StitchingCta } from "@/components/layout/stitching-cta";
import { Emblem } from "@/components/three-d/emblem";
import { PhotoFrame } from "@/components/ui/card";
import { PageHeading, Section, SectionHeading } from "@/components/ui/section";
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
      <header className="wrap grid items-center gap-x-column gap-y-12 pt-page pb-band lg:min-h-svh lg:grid-cols-12 lg:pt-28">
        <PageHeading title={about.title} lead={about.lead} className="lg:col-span-7" />
        <div data-tilt="deep" className="mx-auto w-4/5 max-w-md lg:col-span-5 lg:w-full lg:max-w-none">
          <Emblem width={560} alt={`${site.fullName} emblem`} eager />
        </div>
      </header>

      <Section tone="burgundy" className="grid gap-x-column gap-y-12 lg:grid-cols-12">
        <SectionHeading title={about.statement} effect="words" className="lg:col-span-10" />
        <div data-reveal className="text-muted space-y-5 lg:col-span-5 lg:col-start-8 lead">
          {about.text.map((p) => <p key={p}>{p}</p>)}
        </div>
      </Section>

      <Section>
        <SectionHeading title={about.peopleTitle} />
        <ul className="mt-head grid gap-x-column gap-y-16 sm:grid-cols-2">
          {site.people.map((person) => (
            <li key={person.name} data-reveal>
              {/* Swap for a portrait when one is supplied */}
              <div className="border-gold text-accent relative grid aspect-4/5 place-items-center border border-dashed">
                <span aria-hidden="true" className="font-serif text-[clamp(8rem,22vw,18rem)] leading-none">{person.name[0]}</span>
                <Badge className="absolute bottom-5 left-5">Portrait to be added</Badge>
              </div>
              <h3 className="display-3 mt-5">{person.name}</h3>
              <p className="text-muted mt-1">{person.role}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section seam>
        <SectionHeading title={about.makesTitle}>
          <div className="flex flex-wrap gap-x-8">
            <TextLink href="/collections/women">Women’s Collection</TextLink>
            <TextLink href="/collections/girls">Girls’ Collection</TextLink>
          </div>
        </SectionHeading>
        <ul className="mt-head grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-4 lg:grid-cols-7">
          {(Object.keys(garments) as GarmentId[]).map((id) => (
            <li key={id} className="text-center">
              <PhotoFrame photo={garmentPhotos[id].image} position={garmentPhotos[id].position} sizes="(min-width: 64rem) 13vw, 45vw" shape="aspect-3/4" turn="left" />
              <p className="mt-3 font-serif text-xl">{garments[id].name}</p>
            </li>
          ))}
        </ul>
        <p className="text-muted mt-10 caption">{categories.note}</p>
      </Section>

      <Section seam space="band" className="grid gap-x-column gap-y-4 lg:grid-cols-12">
        <SectionHeading title={about.place.title} size="small" className="lg:col-span-4" />
        <p data-reveal className="max-w-[46ch] lg:col-span-7 lg:col-start-6 lead">
          {about.place.text}{" "}
          <Link href="/contact" className="stitch-link" data-on="">Contact us</Link>
        </p>
      </Section>
      <StitchingCta />
    </>
  );
}
