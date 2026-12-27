import Image from "next/image";
import { StitchingCta } from "@/components/layout/stitching-cta";
import { FramedCard, PhotoCard, PhotoFrame } from "@/components/ui/card";
import { GarmentDrawing } from "@/components/ui/garment-drawing";
import { Section, SectionHeading } from "@/components/ui/section";
import { TextLink } from "@/components/ui/text-link";
import { categories } from "@/content/home";
import type { Collection, CollectionSection } from "@/content/collections";
import { garmentPhotos } from "@/content/garment-photos";
import { garments } from "@/content/garments";
import { formatRupees } from "@/lib/server/orders";
import type { ProductRow } from "@/lib/server/showcase";

function Chapter({ section, flip, drawings }: { section: CollectionSection; flip: boolean; drawings?: boolean }) {
  return (
    <Section id={section.id} seam className="grid gap-x-column gap-y-12 lg:grid-cols-12">
      <div className={`lg:col-span-5 ${flip ? "lg:order-2" : ""}`}>
        <div className="lg:sticky lg:top-28">
          <SectionHeading title={section.title} />
          <p data-reveal className="mt-5 max-w-[44ch] lead">{section.text}</p>
          <div data-reveal className="mt-9">
            <PhotoFrame photo={section.image} alt={section.alt} position={section.position} sizes="(min-width: 64rem) 40vw, 100vw" shape="aspect-4/5 lg:aspect-auto lg:h-[62svh]" />
          </div>
        </div>
      </div>
      <ul className="grid grid-cols-2 content-start gap-x-6 gap-y-12 sm:gap-x-8 sm:gap-y-14 lg:col-span-7">
        {section.garments.map((id) => (
          <li key={id} data-draw-area>
            {drawings ? (
              <>
                <GarmentDrawing id={id} className="text-accent mx-auto w-full max-w-72" />
                <h3 className="display-3 mt-5">{garments[id].name}</h3>
                <p className="text-muted mt-1.5 max-w-[34ch]">{garments[id].text}</p>
              </>
            ) : (
              <PhotoCard
                title={garments[id].name} text={garments[id].text} turn="right"
                photo={garmentPhotos[id].image} alt={garmentPhotos[id].alt} position={garmentPhotos[id].position} sizes="(min-width: 64rem) 27vw, 46vw"
              />
            )}
          </li>
        ))}
      </ul>
    </Section>
  );
}

/** The catalogue: pieces AFSAIRA has published under /admin. Absent until there is one. */
function Pieces({ pieces }: { pieces: ProductRow[] }) {
  return (
    <Section id="pieces" seam>
      <SectionHeading title="Pieces we have made" />
      <p data-reveal className="mt-5 max-w-[52ch] lead">Ask for one like it, in your measurements and your colours.</p>
      <ul className="mt-head grid grid-cols-2 gap-x-6 gap-y-14 sm:gap-x-8 lg:grid-cols-4">
        {pieces.map((piece) => (
          <li key={piece.id}>
            <PhotoCard title={piece.name} text={piece.text} photo={piece.picture} sizes="(min-width: 64rem) 22vw, 46vw" />
            {piece.price !== null && <p className="mt-2">From {formatRupees(piece.price)}</p>}
            <TextLink href={`/custom-stitching?garment=${piece.garment}`} className="mt-1">Ask for one like this<span className="sr-only">: {piece.name}</span></TextLink>
          </li>
        ))}
      </ul>
      {pieces.some((piece) => piece.price !== null) && (
        <p className="text-muted mt-10 max-w-[60ch]">Prices are a starting point. Yours comes in your own quotation, once we know the fabric, design and measurements.</p>
      )}
    </Section>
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
        <div className="wrap grid items-end gap-x-column gap-y-5 pt-12 pb-band lg:grid-cols-12 lg:pt-20">
          <h1 className="display-1 lg:col-span-8">{collection.title}</h1>
          <div className="lg:col-span-4">
            <p className="max-w-[40ch] lead">{collection.lead}</p>
            <p className="text-muted mt-3 max-w-[44ch] caption">{categories.note}</p>
          </div>
        </div>
      </header>
      {collection.sections.map((section, i) => (
        <Chapter key={section.id} section={section} flip={i % 2 === 1} drawings={collection.drawings} />
      ))}
      {pieces.length > 0 && <Pieces pieces={pieces} />}
      {collection.note && (
        <section className="wrap pb-section">
          <FramedCard className="grid gap-x-column gap-y-3 lg:grid-cols-12">
            <h2 className="display-3 lg:col-span-4">{collection.note.title}</h2>
            <p className="max-w-[58ch] lg:col-span-8">{collection.note.text}</p>
          </FramedCard>
        </section>
      )}
      <StitchingCta />
    </>
  );
}
