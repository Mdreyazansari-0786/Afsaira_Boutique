import { GalleryGrid } from "@/components/gallery/gallery-grid";
import { StitchingCta } from "@/components/layout/stitching-cta";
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
      <div className="wrap pt-36 pb-20 lg:pt-44 lg:pb-32">
        <h1 className="display-1">{gallery.title}</h1>
        <p className="mt-6 mb-12 max-w-[52ch] lg:text-lg">{items.some((item) => item.placeholder) ? gallery.text : gallery.ownText}</p>
        <GalleryGrid items={items} />
      </div>
      <StitchingCta />
    </>
  );
}
