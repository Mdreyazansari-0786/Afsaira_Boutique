import Image from "next/image";
import { TextLink } from "@/components/ui/button-link";
import { gallery } from "@/content/home";
import { GalleryStrip } from "./gallery-strip";

export function Gallery() {
  return (
    <section className="border-line overflow-hidden border-t border-dashed py-24 lg:py-36">
      <div className="wrap grid gap-x-10 gap-y-5 lg:grid-cols-12">
        <h2 data-lines className="display-2 lg:col-span-7">{gallery.title}</h2>
        <div data-reveal className="lg:col-span-5 lg:self-end">
          <p className="text-muted max-w-[46ch]">{gallery.text}</p>
          <TextLink href={gallery.link.href} className="mt-3">{gallery.link.label}</TextLink>
        </div>
      </div>
      <div className="mt-12 lg:mt-16">
        <GalleryStrip label={gallery.title}>
          {gallery.items.map((item) => (
            <li key={item.caption} className="w-[72vw] max-w-88 shrink-0 snap-start lg:max-w-104">
              <figure>
                <div data-tilt="card">
                  <Image
                    src={item.image}
                    alt=""
                    sizes="(min-width: 64rem) 416px, 72vw"
                    className="aspect-9/11 w-full object-cover object-top"
                  />
                </div>
                <figcaption className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  {item.caption}
                  {item.placeholder && <span className="placeholder-tag text-muted">Sample</span>}
                </figcaption>
              </figure>
            </li>
          ))}
        </GalleryStrip>
      </div>
    </section>
  );
}
