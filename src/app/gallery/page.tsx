import { GalleryGrid } from "@/components/gallery/gallery-grid";
import { StitchingCta } from "@/components/layout/stitching-cta";
import { galleryItems } from "@/content/gallery";
import { gallery } from "@/content/home";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata({
  title: "Design Gallery",
  description: "Colours, borders and fabrics to start a conversation about your AFSAIRA outfit.",
  path: "/gallery",
});

export default function GalleryPage() {
  return (
    <>
      <div className="wrap pt-36 pb-20 lg:pt-44 lg:pb-32">
        <h1 className="display-1">{gallery.title}</h1>
        <p className="mt-6 mb-12 max-w-[52ch] lg:text-lg">{gallery.text}</p>
        <GalleryGrid items={galleryItems} />
      </div>
      <StitchingCta />
    </>
  );
}
