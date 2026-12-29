"use client";

import { useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { ArrowIcon, PauseIcon, PlayIcon } from "@/components/ui/icons";
import { Photo } from "@/components/ui/photo";
import type { GalleryItem } from "@/content/gallery";
import { galleryCategories, garmentFor } from "@/shared/content/gallery-occasions";
import { away, useTurning } from "@/lib/turning";

export const bookingWith = (item: GalleryItem) =>
  `/custom-stitching?idea=${item.id}${garmentFor[item.occasion] && `&garment=${garmentFor[item.occasion]}`}${item.occasion === "Girls" ? "&for=girl" : ""}`;

type Props = { items: GalleryItem[]; rotate: boolean; seconds: number; label: string; first?: boolean };

/**
 * The designs stand in a half circle in 3D, with the chosen one in front, and the
 * circle turns by itself and never waits (src/lib/turning.ts). People who use a
 * keyboard find a button that stops it; it shows itself to them only.
 * `first` is for a page that opens with it: its picture is fetched before others.
 */
export function Slideshow({ items, rotate, seconds, label, first }: Props) {
  const [running, setRunning] = useState<boolean | null>(null);
  /** Said aloud only after somebody chose a picture, never while it goes on by itself. */
  const [told, setTold] = useState(false);
  const count = items.length;
  const wanted = running ?? rotate;
  const { box, at, setAt, step, playing, swipe } = useTurning<HTMLDivElement>({ count, seconds, on: wanted });
  const item = items[at];
  if (!item) return null;
  const byHand = (by: number) => {
    setTold(true);
    step(by);
  };

  return (
    <div ref={box} role="group" aria-roledescription="slideshow" aria-label={label} className="show" data-playing={playing || undefined}>
      <div {...swipe} className="show-stage">
        {items.map((picture, i) => {
          const o = away(i, at, count);
          const far = Math.abs(o);
          // Two on each side are seen; the third is fetched, so that it is there when its turn comes
          return far <= 3 && (
            <div
              key={picture.id} className="show-card" data-front={o === 0 || undefined} data-far={far > 2 || undefined} aria-hidden={o !== 0}
              onClick={o === 0 ? undefined : () => { setTold(true); setAt(i); }}
              style={{ "--o": o, "--far": far, zIndex: 5 - far } as React.CSSProperties}
            >
              <Photo photo={picture.image} alt={o === 0 ? picture.caption : ""} fill blur draggable={false} preload={first && i === 0} sizes="(min-width: 64rem) 27rem, 68vw" className="object-cover object-top" />
            </div>
          );
        })}
      </div>

      <div className="wrap show-words">
        <div className="show-said">
          <p className="text-muted caption tabular-nums">{at + 1} / {count}<span className="mx-3" aria-hidden="true">·</span>{galleryCategories[item.occasion]}</p>
          <p key={item.id} aria-live={told ? "polite" : "off"} className="show-caption display-3">{item.caption}</p>
        </div>
        <div className="flex items-center gap-2">
          <IconButton framed label="Previous design" onClick={() => byHand(-1)}><ArrowIcon className="size-5 rotate-180" /></IconButton>
          <IconButton framed className={wanted ? "keys-only" : ""} label={wanted ? "Stop the slideshow" : "Start the slideshow"} onClick={() => setRunning(!wanted)}>{wanted ? <PauseIcon /> : <PlayIcon />}</IconButton>
          <IconButton framed label="Next design" onClick={() => byHand(1)}><ArrowIcon /></IconButton>
        </div>
        <ButtonLink href={bookingWith(item)} className="show-book">Have this made for you</ButtonLink>
        <span aria-hidden="true" className="show-time"><span key={`${at}${playing}`} style={{ animationDuration: `${seconds}s` }} /></span>
      </div>
    </div>
  );
}
