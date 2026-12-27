"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowIcon } from "@/components/ui/icons";
import { Photo } from "@/components/ui/photo";
import { SectionHeading } from "@/components/ui/section";
import type { CollectionSection } from "@/content/collections";
import { garments, type GarmentId } from "@/content/garments";
import { stitchingLink } from "@/config/navigation";

/**
 * Garments as a list of names beside one large photograph. Pointing at a name
 * turns its photograph into place. On touch screens each name has its own.
 */
export function GarmentIndex({ section, flip, girl }: { section: CollectionSection; flip: boolean; girl?: boolean }) {
  const [shown, setShown] = useState<GarmentId | null>(null);
  const photo = (shown && section.photos[shown]) || section.feature;
  return (
    <div className="grid items-center gap-x-column gap-y-12 lg:grid-cols-12">
      <div className={`lg:col-span-6 ${flip ? "lg:order-2" : ""}`}>
        <div data-tilt="card" className="relative aspect-4/5 overflow-hidden lg:aspect-auto lg:h-[86svh] lg:min-h-136">
          <Photo
            key={photo.image.src} photo={photo.image} alt={photo.alt ?? ""} fill blur sizes="(min-width: 64rem) 47vw, 100vw"
            className="stack-photo object-cover" style={{ objectPosition: photo.position }}
          />
          {photo.caption && <p className="bg-page caption absolute bottom-0 left-0 px-4 py-2">{photo.caption}</p>}
        </div>
      </div>
      <div className="lg:col-span-6">
        <SectionHeading title={section.title} />
        <p data-reveal className="lead mt-5 max-w-[44ch]">{section.text}</p>
        <ul className="border-line mt-10 border-t border-dashed" onPointerLeave={() => setShown(null)}>
          {section.garments.map((id) => {
            const own = section.photos[id];
            return (
              <li key={id} className="border-line border-b border-dashed">
                <Link
                  href={stitchingLink(id, girl)} className="group flex items-center gap-5 py-5"
                  onPointerEnter={(event) => event.pointerType === "mouse" && setShown(id)} onFocus={() => setShown(id)}
                >
                  {own && (
                    <span className="relative block aspect-3/4 w-18 shrink-0 overflow-hidden lg:pointer-fine:hidden">
                      <Photo photo={own.image} alt="" fill sizes="5rem" className="object-cover" style={{ objectPosition: own.position }} />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block font-serif text-[clamp(1.875rem,1.4rem+1.6vw,3rem)] leading-tight"><span className="stitch-link">{garments[id].name}</span></span>
                    <span className="text-muted mt-1 block">{garments[id].text}</span>
                  </span>
                  <span className="sr-only">Have one made</span>
                  <ArrowIcon className="text-accent size-6 shrink-0" />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
