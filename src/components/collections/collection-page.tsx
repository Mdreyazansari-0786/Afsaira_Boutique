import Image from "next/image";
import Link from "next/link";
import { StitchingCta } from "@/components/layout/stitching-cta";
import { GarmentDrawing } from "@/components/ui/garment-drawing";
import { Photo } from "@/components/ui/photo";
import { categories } from "@/content/home";
import type { Collection, CollectionSection } from "@/content/collections";
import { garmentPhotos } from "@/content/garment-photos";
import { garments } from "@/content/garments";
import { formatRupees } from "@/lib/server/orders";
import type { ProductRow } from "@/lib/server/showcase";

function Section({ section, flip, drawings }: { section: CollectionSection; flip: boolean; drawings?: boolean }) {
  return (
    <section id={section.id} className="border-line border-t border-dashed py-20 lg:py-32">
      <div className="wrap grid gap-x-12 gap-y-12 lg:grid-cols-12 xl:gap-x-20">
        <div className={`lg:col-span-5 ${flip ? "lg:order-2" : ""}`}>
          <div className="lg:sticky lg:top-28">
            <h2 data-lines className="display-2">{section.title}</h2>
            <p data-reveal className="mt-5 max-w-[44ch] lg:text-lg">{section.text}</p>
            <div data-reveal className="mt-9">
              <div data-tilt="card" className="aspect-4/5 overflow-hidden lg:aspect-auto lg:h-[62svh]">
                <Image src={section.image} alt={section.alt} fill sizes="(min-width: 64rem) 40vw, 100vw" className="object-cover" style={{ objectPosition: section.position }} />
              </div>
            </div>
          </div>
        </div>
        <ul className="grid grid-cols-2 content-start gap-x-6 gap-y-12 sm:gap-x-8 sm:gap-y-14 lg:col-span-7">
          {section.garments.map((id) => (
            <li key={id} data-draw-area>
              {drawings ? (
                <GarmentDrawing id={id} className="text-accent mx-auto w-full max-w-72" />
              ) : (
                <div data-turn="right">
                  <div data-tilt="card" className="aspect-4/5 overflow-hidden">
                    <Image src={garmentPhotos[id].image} alt={garmentPhotos[id].alt ?? ""} fill sizes="(min-width: 64rem) 27vw, 46vw" className="object-cover" style={{ objectPosition: garmentPhotos[id].position }} />
                  </div>
                </div>
              )}
              <h3 className="display-3 mt-5">{garments[id].name}</h3>
              <p className="text-muted mt-1.5 max-w-[34ch]">{garments[id].text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** The catalogue: pieces AFSAIRA has published under /admin. Absent until there is one. */
function Pieces({ pieces }: { pieces: ProductRow[] }) {
  return (
    <section id="pieces" className="border-line border-t border-dashed py-20 lg:py-32">
      <div className="wrap">
        <h2 data-lines className="display-2">Pieces we have made</h2>
        <p data-reveal className="mt-5 max-w-[52ch] lg:text-lg">Ask for one like it, in your measurements and your colours.</p>
        <ul className="mt-12 grid grid-cols-2 gap-x-6 gap-y-14 sm:gap-x-8 lg:grid-cols-4">
          {pieces.map((piece) => (
            <li key={piece.id}>
              <div data-tilt="card" className="aspect-4/5 overflow-hidden">
                <Photo photo={piece.picture} alt="" fill sizes="(min-width: 64rem) 22vw, 46vw" className="object-cover" />
              </div>
              <h3 className="display-3 mt-5">{piece.name}</h3>
              <p className="text-muted mt-1.5 max-w-[34ch]">{piece.text}</p>
              {piece.price !== null && <p className="mt-2">From {formatRupees(piece.price)}</p>}
              <Link href={`/custom-stitching?garment=${piece.garment}`} className="group mt-1 inline-flex min-h-11 items-center font-medium">
                <span className="stitch-link" data-on="">Ask for one like this<span className="sr-only">: {piece.name}</span></span>
              </Link>
            </li>
          ))}
        </ul>
        {pieces.some((piece) => piece.price !== null) && (
          <p className="text-muted mt-10 max-w-[60ch]">Prices are a starting point. Yours comes in your own quotation, once we know the fabric, design and measurements.</p>
        )}
      </div>
    </section>
  );
}

export function CollectionPage({ collection, pieces }: { collection: Collection; pieces: ProductRow[] }) {
  return (
    <>
      <header className="pt-18">
        <div className="relative h-[34svh] min-h-60 overflow-hidden lg:h-[46svh]">
          <div data-parallax className="absolute inset-x-0 -inset-y-[7%]">
            <Image src={collection.band} alt="" fill preload sizes="100vw" className="object-cover" style={{ objectPosition: collection.bandPosition }} />
          </div>
        </div>
        <div className="wrap grid items-end gap-x-12 gap-y-5 py-12 lg:grid-cols-12 lg:py-20">
          <h1 className="display-1 lg:col-span-8">{collection.title}</h1>
          <div className="lg:col-span-4">
            <p className="max-w-[40ch] lg:text-lg">{collection.lead}</p>
            <p className="text-muted mt-3 max-w-[44ch] text-[0.9375rem]">{categories.note}</p>
          </div>
        </div>
      </header>
      {collection.sections.map((section, i) => (
        <Section key={section.id} section={section} flip={i % 2 === 1} drawings={collection.drawings} />
      ))}
      {pieces.length > 0 && <Pieces pieces={pieces} />}
      {collection.note && (
        <section className="wrap pb-20 lg:pb-32">
          <div data-reveal className="border-gold grid gap-x-12 gap-y-3 border border-dashed px-6 py-10 sm:px-10 lg:grid-cols-12">
            <h2 className="display-3 lg:col-span-4">{collection.note.title}</h2>
            <p className="max-w-[58ch] lg:col-span-8">{collection.note.text}</p>
          </div>
        </section>
      )}
      <StitchingCta />
    </>
  );
}
