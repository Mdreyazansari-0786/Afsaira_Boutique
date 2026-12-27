import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { NextPage } from "@/components/layout/next-page";
import { SplitPage } from "@/components/layout/split-page";
import { StitchingCta } from "@/components/layout/stitching-cta";
import { ButtonLink } from "@/components/ui/button";
import { FramedCard, PhotoCard, PhotoFrame } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Section, SectionHeading } from "@/components/ui/section";
import { TextLink } from "@/components/ui/text-link";
import { stitchingLink } from "@/config/navigation";
import type { Collection, CollectionSection } from "@/content/collections";
import { garments } from "@/content/garments";
import { sampleNote } from "@/content/home";
import { formatRupees } from "@/lib/server/orders";
import type { ProductRow } from "@/lib/server/showcase";
import { GarmentIndex } from "./garment-index";

function Cards({ section, flip, girl }: { section: CollectionSection; flip: boolean; girl?: boolean }) {
  return (
    <div className="grid gap-x-column gap-y-12 lg:grid-cols-12">
      <div className={`lg:col-span-5 ${flip ? "lg:order-2" : ""}`}>
        <div className="lg:sticky lg:top-28">
          <SectionHeading title={section.title} />
          <p data-reveal className="lead mt-5 max-w-[44ch]">{section.text}</p>
          <div className="mt-9">
            <PhotoFrame
              photo={section.feature.image} alt={section.feature.alt} position={section.feature.position} turn={flip ? "right" : "left"}
              sizes="(min-width: 64rem) 40vw, 100vw" shape="aspect-4/5 lg:aspect-auto lg:h-[62svh]"
            />
          </div>
        </div>
      </div>
      <ul className="grid grid-cols-2 content-start gap-x-6 gap-y-12 sm:gap-x-8 sm:gap-y-14 lg:col-span-7">
        {section.garments.map((id, i) => {
          const photo = section.photos[id] ?? section.feature;
          return (
            <li key={id} className={i % 2 ? "lg:mt-band" : ""}>
              <PhotoCard
                title={garments[id].name} text={garments[id].text} href={stitchingLink(id, girl)} turn="right"
                photo={photo.image} alt={photo.alt} position={photo.position} sizes="(min-width: 64rem) 27vw, 46vw"
              >
                <span className="stitch-link mt-3 font-medium" data-on="">Have one made</span>
              </PhotoCard>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** The catalogue: pieces AFSAIRA has published under /admin. Says so while there are none. */
function Pieces({ pieces }: { pieces: ProductRow[] }) {
  if (!pieces.length) {
    return (
      <Section id="pieces" space="band">
        <EmptyState title="Pieces we have made" text="Finished AFSAIRA outfits will be shown here once they have been photographed. Until then, the design gallery has ideas to start from.">
          <TextLink href="/gallery">Visit the design gallery</TextLink>
        </EmptyState>
      </Section>
    );
  }
  return (
    <Section id="pieces">
      <SectionHeading title="Pieces we have made" />
      <p data-reveal className="lead mt-5 max-w-[52ch]">Ask for one like it, in your measurements and your colours.</p>
      <ul className="mt-head grid grid-cols-2 gap-x-6 gap-y-14 sm:gap-x-8 lg:grid-cols-4">
        {pieces.map((piece) => (
          <li key={piece.id}>
            <PhotoCard title={piece.name} text={piece.text} photo={piece.picture} sizes="(min-width: 64rem) 22vw, 46vw" />
            {piece.price !== null && <p className="mt-2">From {formatRupees(piece.price)}</p>}
            <TextLink href={stitchingLink(piece.garment, piece.collection === "girls")} className="mt-1">Ask for one like this<span className="sr-only">: {piece.name}</span></TextLink>
          </li>
        ))}
      </ul>
      {pieces.some((piece) => piece.price !== null) && (
        <p className="text-muted mt-10 max-w-[60ch]">Prices are a starting point. Yours comes in your own quotation, once we know the fabric, design and measurements.</p>
      )}
    </Section>
  );
}

type Props = { collection: Collection; pieces: ProductRow[]; next: Collection };

export function CollectionPage({ collection, pieces, next }: Props) {
  const { title, href, lead, photo, detail, girl, sections, note } = collection;
  return (
    <>
      <SplitPage photo={photo} detail={detail}>
        <Breadcrumbs trail={[{ label: "Collections", href: "/collections" }, { label: title, href }]} />
        <div className="mt-10 lg:my-auto lg:py-10">
          <h1 className="display-1">{title}</h1>
          <p className="lead mt-7 max-w-[36ch]">{lead}</p>
          <ButtonLink href="/custom-stitching" className="mt-9">Book Your Custom Stitching</ButtonLink>
        </div>
        <div className="mt-10 lg:mt-0">
          <nav aria-label="In this collection">
            <ul className="flex flex-wrap gap-x-8">
              {sections.map((section) => (
                <li key={section.id}><TextLink href={`#${section.id}`}>{section.title}</TextLink></li>
              ))}
            </ul>
          </nav>
          <p className="text-muted caption mt-3 max-w-[44ch]">{sampleNote}</p>
        </div>
      </SplitPage>
      {sections.map((section, i) => {
        const Layout = section.layout === "list" ? GarmentIndex : Cards;
        return (
          <Section key={section.id} id={section.id} tone={section.tone}>
            <Layout section={section} flip={i % 2 === 1} girl={girl} />
          </Section>
        );
      })}
      <Pieces pieces={pieces} />
      {note && (
        <section className="wrap pb-band">
          <FramedCard className="grid gap-x-column gap-y-3 lg:grid-cols-12">
            <h2 className="display-3 lg:col-span-4">{note.title}</h2>
            <p className="max-w-[58ch] lg:col-span-8">{note.text}</p>
          </FramedCard>
        </section>
      )}
      <NextPage title={next.title} href={next.href} photo={next.photo} />
      <StitchingCta />
    </>
  );
}
