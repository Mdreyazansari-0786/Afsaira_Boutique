import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { GalleryGrid } from "@/components/gallery/gallery-grid";
import { StitchingCta } from "@/components/layout/stitching-cta";
import { PageHeading } from "@/components/ui/section";
import { gallery } from "@/content/home";
import { pageMetadata } from "@/lib/page-metadata";
import { galleryForVisitors } from "@/lib/server/showcase";

export const metadata = pageMetadata({
  title: "Design Gallery",
  description: "Colours, borders and fabrics to start a conversation about your AFSAIRA outfit.",
  path: "/gallery",
});

/** Kept ready-made. Rebuilt when staff change the gallery, and once a day in any case. */
export const revalidate = 86400;

export default async function GalleryPage() {
  const items = await galleryForVisitors();
  return (
    <>
      <div className="wrap pt-28 pb-section">
        <Breadcrumbs trail={[{ label: "Design Gallery", href: "/gallery" }]} />
        <PageHeading title={gallery.title} lead={items.some((item) => item.placeholder) ? gallery.text : gallery.ownText} className="mt-8 mb-head lg:mt-12" />
        <GalleryGrid items={items} />
      </div>
      <StitchingCta />
    </>
  );
}
