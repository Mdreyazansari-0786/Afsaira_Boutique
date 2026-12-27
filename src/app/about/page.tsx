import Image from "next/image";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { StitchingCta } from "@/components/layout/stitching-cta";
import { Emblem } from "@/components/three-d/emblem";
import { Badge } from "@/components/ui/badge";
import { PhotoCard, PhotoFrame } from "@/components/ui/card";
import { Section, SectionHeading } from "@/components/ui/section";
import { TextLink } from "@/components/ui/text-link";
import { stitchingLink } from "@/config/navigation";
import { site } from "@/config/site";
import { garmentPhotos } from "@/content/garment-photos";
import { garments, type GarmentId } from "@/content/garments";
import { sampleNote } from "@/content/home";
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
      <section data-hero className="on-photo bg-page relative flex min-h-svh flex-col justify-end overflow-clip">
        <div className="wide-photo">
          <Image src={about.photo.image} alt={about.photo.alt} fill preload placeholder="blur" sizes="(min-width: 64rem) 100vw, 150vh" className="object-cover" style={{ objectPosition: about.photo.position }} />
        </div>
        <div className="wrap relative pt-[46svh] pb-14 lg:pt-28 lg:pb-20">
          <Breadcrumbs trail={[{ label: "About", href: "/about" }]} />
          <h1 className="display-1 mt-6 max-w-[11ch] text-[clamp(3.25rem,1.6rem+5.4vw,7.25rem)]">{about.title}</h1>
          <p className="lead mt-6 max-w-[40ch]">{about.lead}</p>
        </div>
      </section>

      <Section tone="burgundy" className="grid items-center gap-x-column gap-y-14 lg:grid-cols-12">
        <SectionHeading title={about.statement} effect="words" className="lg:col-span-12" />
        <div data-tilt="deep" className="mx-auto w-3/5 max-w-xs lg:col-span-4 lg:col-start-2 lg:w-full lg:max-w-sm">
          <Emblem width={400} alt={`${site.fullName} emblem`} />
        </div>
        <div data-reveal className="text-muted lead space-y-5 lg:col-span-5 lg:col-start-8">
          {about.text.map((p) => <p key={p}>{p}</p>)}
        </div>
      </Section>

      <Section className="grid items-center gap-x-column gap-y-12 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <PhotoFrame photo={about.storyPhoto.image} alt={about.storyPhoto.alt} sizes="(min-width: 64rem) 46vw, 100vw" turn="left" drift />
        </div>
        <div className="lg:col-span-5 lg:col-start-8">
          <SectionHeading title={about.storyTitle} />
          {about.story ? (
            <div data-reveal className="lead mt-6 space-y-5">{about.story.map((p) => <p key={p}>{p}</p>)}</div>
          ) : (
            <div data-reveal className="mt-7">
              <Badge>To be added</Badge>
              <p className="lead text-muted mt-4 max-w-[40ch]">{about.storyToCome}</p>
            </div>
          )}
        </div>
      </Section>

      <Section seam>
        <SectionHeading title={about.peopleTitle} />
        <ul className="mt-head grid gap-x-column gap-y-14 sm:grid-cols-2">
          {site.people.map((person, i) => (
            <li key={person.name} className={i % 2 ? "sm:mt-section" : ""}>
              {/* Swap for a portrait when one is supplied, and take the badge out */}
              <PhotoCard
                title={person.name} text={person.role} photo={(about.portraits[i] ?? about.portraits[0]).image} sizes="(min-width: 40rem) 46vw, 100vw" turn={i % 2 ? "right" : "left"}
                badge={<span className="bg-page text-ink caption block px-4 py-2">Portrait to be added</span>}
              />
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="espresso">
        <SectionHeading title={about.makesTitle}>
          <div className="flex flex-wrap gap-x-8">
            <TextLink href="/collections/women">Women’s Collection</TextLink>
            <TextLink href="/collections/girls">Girls’ Collection</TextLink>
          </div>
        </SectionHeading>
        <ul className="mt-head grid grid-cols-2 gap-x-6 gap-y-12 sm:gap-x-8 lg:grid-cols-4">
          {(Object.keys(garments) as GarmentId[]).map((id) => (
            <li key={id}>
              <PhotoCard
                title={garments[id].name} href={stitchingLink(id)} photo={garmentPhotos[id].image} position={garmentPhotos[id].position}
                sizes="(min-width: 64rem) 22vw, 46vw" shape="aspect-3/4" turn="left"
              />
            </li>
          ))}
          <li className="border-line flex flex-col justify-end border-t border-dashed pt-6 sm:border-t-0 sm:pt-0">
            <h3 className="display-3">{about.other.title}</h3>
            <p className="text-muted mt-2 max-w-[28ch]">{about.other.text}</p>
            <TextLink href={stitchingLink("other")} className="mt-2">{about.other.link}</TextLink>
          </li>
        </ul>
        <p className="text-muted caption mt-10">{sampleNote}</p>
      </Section>

      <Section className="grid items-center gap-x-column gap-y-10 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <SectionHeading title={about.place.title} />
          <p data-reveal className="lead mt-5 max-w-[44ch]">{about.place.text}</p>
          <TextLink href="/contact" className="mt-5">Contact us</TextLink>
        </div>
        <div className="lg:col-span-5 lg:col-start-8">
          <PhotoFrame photo={about.place.photo.image} alt={about.place.photo.alt} position={about.place.photo.position} sizes="(min-width: 64rem) 38vw, 100vw" turn="right" />
        </div>
      </Section>
      <StitchingCta />
    </>
  );
}
