import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { StitchingCta } from "@/components/layout/stitching-cta";
import { PhotoCard } from "@/components/ui/card";
import { PageHeading } from "@/components/ui/section";
import { TextLink } from "@/components/ui/text-link";
import { collectionsPage } from "@/content/collections";
import { sampleNote } from "@/content/home";
import { pageMetadata } from "@/lib/page-metadata";

const { title, description, lead, items } = collectionsPage;
export const metadata = pageMetadata({ title, description, path: "/collections" });

export default function CollectionsPage() {
  return (
    <>
      <div className="wrap pt-28 pb-section">
        <Breadcrumbs trail={[{ label: title, href: "/collections" }]} />
        <PageHeading title={title} lead={lead} className="mt-8 lg:mt-12" />
        <ul className="mt-head grid gap-x-column gap-y-16 lg:grid-cols-12">
          {items.map(({ collection, photo }, i) => (
            <li key={collection.href} className={i ? "lg:col-span-5 lg:mt-section" : "lg:col-span-7"}>
              <PhotoCard
                level="h2" title={collection.title} text={collection.lead} href={collection.href} photo={photo.image} alt={photo.alt} position={photo.position}
                sizes={i ? "(min-width: 64rem) 40vw, 100vw" : "(min-width: 64rem) 56vw, 100vw"} shape="aspect-4/5" turn={i ? "right" : "left"} drift
              />
              <ul className="mt-4 flex flex-wrap gap-x-7">
                {collection.sections.map((section) => (
                  <li key={section.id}><TextLink href={`${collection.href}#${section.id}`}>{section.title}</TextLink></li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <p className="text-muted caption mt-12">{sampleNote}</p>
      </div>
      <StitchingCta />
    </>
  );
}
