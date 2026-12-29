import type { Metadata } from "next";
import { Banner } from "@/components/home/banner";
import { Bespoke } from "@/components/home/bespoke";
import { Bridal } from "@/components/home/bridal";
import { Craft } from "@/components/home/craft";
import { Doors } from "@/components/home/doors";
import { Featured } from "@/components/home/featured";
import { Gallery } from "@/components/home/gallery";
import { Hero } from "@/components/home/hero";
import { Ribbon } from "@/components/home/ribbon";
import { Runway } from "@/components/home/runway";
import { Testimonials } from "@/components/home/testimonials";
import { StructuredData } from "@/components/ui/structured-data";
import { site } from "@/shared/site";
import { readSettings, shownCategories } from "@/lib/api/website";
import type { SectionId } from "@/shared/settings";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** Rebuilt when staff change something that stands here, and at most a minute late in any case. */
export const revalidate = 60;

/** Staff choose their order, and which of them are shown, under /admin/homepage. */
const sections: Record<SectionId, React.ComponentType> = { categories: async () => <Runway categories={await shownCategories()} />, featured: Featured, bridal: Bridal, craft: Craft, bespoke: Bespoke, gallery: Gallery, testimonials: Testimonials };

export default async function HomePage() {
  const [words, { phone, email, address, instagram }, categories] = await Promise.all([readSettings("homepage"), readSettings("store"), shownCategories()]);
  /** For search engines. Details that are not filled in yet are left out. */
  const about = {
    "@graph": [
      {
        // A shop people can visit only once the address is known
        "@type": address ? "ClothingStore" : "Organization", "@id": `${site.url}/#afsaira`, name: site.fullName, alternateName: site.name, description: site.description, slogan: site.tagline,
        url: site.url, logo: `${site.url}/apple-icon.png`, telephone: phone ?? undefined, email: email ?? undefined, address: address ?? undefined, sameAs: instagram ?? undefined,
      },
      { "@type": "WebSite", "@id": `${site.url}/#website`, name: site.name, url: site.url, inLanguage: "en-IN", publisher: { "@id": `${site.url}/#afsaira` } },
    ],
  };
  return (
    <>
      <Hero words={words} />
      <Ribbon names={categories.map(({ name }) => name)} />
      <Banner {...words.banner} />
      <Doors />
      {words.sections.filter(({ on }) => on).map(({ id }) => {
        const Part = sections[id];
        return <Part key={id} />;
      })}
      <StructuredData data={about} />
    </>
  );
}
