import type { Metadata } from "next";
import { BrandIntro } from "@/components/home/brand-intro";
import { Craft } from "@/components/home/craft";
import { Gallery } from "@/components/home/gallery";
import { Girls } from "@/components/home/girls";
import { Hero } from "@/components/home/hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { Occasions } from "@/components/home/occasions";
import { Social } from "@/components/home/social";
import { Stitching } from "@/components/home/stitching";
import { Testimonials } from "@/components/home/testimonials";
import { Women } from "@/components/home/women";
import { StructuredData } from "@/components/ui/structured-data";
import { site } from "@/config/site";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** Rebuilt when staff change the gallery, and once a day in any case. */
export const revalidate = 86400;

const { phone, email, address } = site.contact;
/** For search engines. Details that are not filled in yet are left out. */
const about = {
  "@graph": [
    {
      "@type": "Organization", "@id": `${site.url}/#afsaira`, name: site.fullName, alternateName: site.name, description: site.description, slogan: site.tagline,
      url: site.url, logo: `${site.url}/apple-icon.png`, telephone: phone ?? undefined, email: email ?? undefined, address: address ?? undefined, sameAs: site.social.instagram ?? undefined,
    },
    { "@type": "WebSite", "@id": `${site.url}/#website`, name: site.name, url: site.url, inLanguage: "en-IN", publisher: { "@id": `${site.url}/#afsaira` } },
  ],
};

export default function HomePage() {
  return (
    <>
      <Hero />
      <BrandIntro />
      <Stitching />
      <Women />
      <Occasions />
      <Girls />
      <Gallery />
      <HowItWorks />
      <Craft />
      <Testimonials />
      <Social />
      <StructuredData data={about} />
    </>
  );
}
