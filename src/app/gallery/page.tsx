import { GalleryGrid } from "@/components/gallery/gallery-grid";
import { Slideshow } from "@/components/gallery/slideshow";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { StitchingCta } from "@/components/layout/stitching-cta";
import { PageHeading } from "@/components/ui/section";
import { gallery } from "@/content/home";
import { pageMetadata } from "@/lib/page-metadata";
import { galleryForVisitors } from "@/lib/server/showcase";
import { readSettings } from "@/lib/server/site-settings";

export const metadata = pageMetadata({
  title: "Gallery",
  description: "Kurtis, suits, lehengas, palazzos, festive and bridal wear. Choose a design you like and have it made by AFSAIRA.",
  path: "/gallery",
});

/** Kept ready-made. Rebuilt when staff change the gallery, and once a day in any case. */
export const revalidate = 86400;

export default async function GalleryPage() {
  const [items, { rotate, seconds }] = await Promise.all([galleryForVisitors(), readSettings("gallery")]);
  return (
    <>
      <section data-hero data-dark className="on-espresso overflow-x-clip">
        <div className="wrap pt-28">
          <Breadcrumbs trail={[{ label: "Gallery", href: "/gallery" }]} />
          <PageHeading title={gallery.title} lead={items.some((item) => item.placeholder) ? gallery.text : gallery.ownText} className="mt-8 mb-6 lg:mt-10" />
        </div>
        <div className="pb-band">
          <Slideshow items={items.slice(0, 12)} rotate={rotate} seconds={seconds} label="Chosen designs" first />
        </div>
      </section>
      <div className="wrap overflow-x-clip py-band"><GalleryGrid items={items} /></div>
      <StitchingCta />
    </>
  );
}
