import { Slideshow } from "@/components/gallery/slideshow";
import { TextLink } from "@/components/ui/text-link";
import { gallery } from "@/content/home";
import { galleryForVisitors } from "@/lib/server/showcase";
import { readSettings } from "@/lib/server/site-settings";

export async function Gallery() {
  const [items, { rotate, seconds }] = await Promise.all([galleryForVisitors(), readSettings("gallery")]);
  if (!items.length) return null;
  return (
    <section data-dark className="on-espresso overflow-x-clip">
      <div className="wrap py-section">
        <div className="mb-head flex flex-wrap items-end justify-between gap-x-column gap-y-4">
          <h2 data-lines className="display-1">{gallery.title}</h2>
          <TextLink href={gallery.link.href} className="pb-2">{gallery.link.label}</TextLink>
        </div>
        <Slideshow items={items.slice(0, 10)} rotate={rotate} seconds={seconds} label={gallery.title} />
      </div>
    </section>
  );
}
