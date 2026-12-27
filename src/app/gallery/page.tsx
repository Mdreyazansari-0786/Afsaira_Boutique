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
      <div className="wrap pt-page pb-section">
        <PageHeading title={gallery.title} lead={items.some((item) => item.placeholder) ? gallery.text : gallery.ownText} className="mb-head" />
        <GalleryGrid items={items} />
      </div>
      <StitchingCta />
    </>
  );
}
