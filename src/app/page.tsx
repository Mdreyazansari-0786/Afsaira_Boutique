import type { Metadata } from "next";
import { Bespoke } from "@/components/home/bespoke";
import { Craft } from "@/components/home/craft";
import { Finale } from "@/components/home/finale";
import { Gallery } from "@/components/home/gallery";
import { Hero } from "@/components/home/hero";
import { Signature } from "@/components/home/signature";
import { Testimonials } from "@/components/home/testimonials";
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
      <Signature />
      <Craft />
      <Bespoke />
      <Gallery />
      <Testimonials />
      <Finale />
      <StructuredData data={about} />
    </>
  );
}
