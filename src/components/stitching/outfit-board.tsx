"use client";

import { PhotoStack, type StackPhoto } from "@/components/three-d/photo-stack";
import { garmentPhotos } from "@/content/garment-photos";
import { boardStart, fabricPhotos, occasionPhotos } from "@/content/stitching-form";
import { fabrics, garmentLabel, occasions, type GarmentChoice } from "@/lib/enquiry/options";
import type { Draft } from "@/lib/enquiry/schema";

export function boardPhotos({ garment, fabric, occasion }: Draft): StackPhoto[] {
  const quiet = (photo: StackPhoto) => ({ ...photo, alt: "" });
  return [
    quiet(garmentPhotos[garment as GarmentChoice] ?? boardStart[0]),
    quiet(fabricPhotos[fabric as keyof typeof fabrics] ?? boardStart[1]),
    quiet(occasionPhotos[occasion as keyof typeof occasions] ?? boardStart[2]),
  ];
}

/** Fills up with photographs as the customer chooses. */
export function OutfitBoard({ draft }: { draft: Draft }) {
  const chosen = [
    draft.garment && garmentLabel(draft.garment),
    fabrics[draft.fabric as keyof typeof fabrics]?.label,
    occasions[draft.occasion as keyof typeof occasions],
  ].filter(Boolean);
  return (
    <div>
      <PhotoStack photos={boardPhotos(draft)} sizes="28vw" />
      <p className="mt-8 font-serif text-2xl">{chosen.length ? chosen.join(", ") : "Your outfit starts here"}</p>
      <p className="text-muted mt-1.5 text-[0.9375rem]">Sample photographs. Yours is made to your own design.</p>
    </div>
  );
}
