"use client";

import { Photo } from "@/components/ui/photo";
import type { Photograph } from "@/content/gallery";
import { useStopped } from "@/lib/film";
import { useTurning } from "@/lib/turning";

/** Photographs that melt into one another without end. `late` changes them out of step with a neighbour. */
export function PassingPhotos({ photos, late }: { photos: Photograph[]; late: boolean }) {
  const stopped = useStopped();
  const { box, at } = useTurning<HTMLDivElement>({ count: photos.length, seconds: late ? 4.4 : 3.6, on: !stopped });
  return (
    <div ref={box} aria-hidden="true" className="passing">
      {photos.map((photo, i) => (
        // The one after is fetched early, so that it is there when its turn comes
        (i === at || i === (at + 1) % photos.length || i === (at + photos.length - 1) % photos.length) && (
          <div key={photo.src} data-on={i === at || undefined}><Photo photo={photo} alt="" fill sizes="(min-width: 64rem) 50vw, 100vw" className="object-cover" /></div>
        )
      ))}
    </div>
  );
}
