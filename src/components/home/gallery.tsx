import { PhotoRing } from "@/components/three-d/photo-ring";
import { Badge } from "@/components/ui/badge";
import { Photo } from "@/components/ui/photo";
import { SectionHeading } from "@/components/ui/section";
import { TextLink } from "@/components/ui/text-link";
import { gallery } from "@/content/home";
import { galleryForVisitors } from "@/lib/server/showcase";
import { GalleryStrip } from "./gallery-strip";

/** A ring needs this many photographs to look like one. Fewer are shown in a row. */
const RING = 6;

export async function Gallery() {
  const items = (await galleryForVisitors()).slice(0, 8);
  const samples = items.some((item) => item.placeholder);
  return (
    <section className="border-line overflow-hidden border-t border-dashed py-section">
      <div className="wrap grid gap-x-column gap-y-5 lg:grid-cols-12">
        <SectionHeading title={gallery.title} className="lg:col-span-7" />
        <div data-reveal className="lg:col-span-5 lg:self-end">
          <p className="text-muted max-w-[46ch]">{samples ? gallery.text : gallery.ownText}</p>
          <TextLink href={gallery.link.href} className="mt-3">{gallery.link.label}</TextLink>
        </div>
      </div>
      <div className="mt-head">
        {items.length >= RING ? (
          <PhotoRing photos={items.map(({ id, image, caption }) => ({ id, image, caption }))} label={gallery.title} note={samples ? "Sample photographs" : undefined} />
        ) : (
          <GalleryStrip label={gallery.title}>
            {items.map((item) => (
              <li key={item.id} className="w-[72vw] max-w-88 shrink-0 snap-start lg:max-w-104">
                <figure>
                  <div data-tilt="card">
                    <Photo photo={item.image} alt="" sizes="(min-width: 64rem) 416px, 72vw" className="aspect-9/11 w-full object-cover object-top" />
                  </div>
                  <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    {item.caption}
                    {item.placeholder && <Badge>Sample</Badge>}
                  </figcaption>
                </figure>
              </li>
            ))}
          </GalleryStrip>
        )}
      </div>
    </section>
  );
}
