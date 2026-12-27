"use client";

import Image from "next/image";
import { PhotoStack, type StackPhoto } from "@/components/three-d/photo-stack";
import { garmentPhotos } from "@/content/garment-photos";
import { boardStart, fabricPhotos, occasionPhotos } from "@/content/stitching-form";
import { fabrics, garmentLabel, occasions, type GarmentChoice } from "@/lib/enquiry/options";
import type { Draft } from "@/lib/enquiry/schema";
import type { Picture } from "./draft-store";

export function boardPhotos({ garment, fabric, occasion }: Draft): StackPhoto[] {
  const quiet = (photo: StackPhoto) => ({ ...photo, alt: "" });
  return [
    quiet(garmentPhotos[garment as GarmentChoice] ?? boardStart[0]),
    quiet(fabricPhotos[fabric as keyof typeof fabrics] ?? boardStart[1]),
    quiet(occasionPhotos[occasion as keyof typeof occasions] ?? boardStart[2]),
  ];
}

/** Fills up with photographs as the customer chooses. */
export function OutfitBoard({ draft, pictures }: { draft: Draft; pictures: Picture[] }) {
  const chosen = [
    draft.garment && garmentLabel(draft.garment),
    fabrics[draft.fabric as keyof typeof fabrics]?.label,
    occasions[draft.occasion as keyof typeof occasions],
  ].filter(Boolean);
  return (
    <div>
      <PhotoStack photos={boardPhotos(draft)} sizes="28vw" />
      <p className="mt-8 font-serif text-2xl">{chosen.length ? chosen.join(", ") : "Your outfit starts here"}</p>
      <p className="text-muted mt-1.5 caption">Sample photographs. Yours is made to your own design.</p>
      {pictures.length > 0 && (
        <ul className="mt-6 flex gap-3" aria-label="Your pictures">
          {pictures.map((p, i) => (
            <li key={p.id} data-tilt="card" className="stack-photo aspect-3/4 w-16">
              <Image src={p.thumb} alt={`Picture ${i + 1}: ${p.name}`} fill unoptimized className="object-cover" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
