"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { IconButton } from "@/components/ui/icon-button";
import { ArrowIcon, PauseIcon, PlayIcon } from "@/components/ui/icons";
import { Photo } from "@/components/ui/photo";
import type { GalleryItem } from "@/content/gallery";
import { galleryCategories, garmentFor } from "@/content/gallery-occasions";
import { useCalm } from "@/lib/calm";

export const bookingWith = (item: GalleryItem) =>
  `/custom-stitching?idea=${item.id}${garmentFor[item.occasion] && `&garment=${garmentFor[item.occasion]}`}${item.occasion === "Girls" ? "&for=girl" : ""}`;

type Props = { items: GalleryItem[]; rotate: boolean; seconds: number; label: string };

/**
 * One design at a time, melting into the next. It goes on by itself while it is
 * on the screen and nobody is pointing at it, touching it or tabbing through it;
 * a button stops it for good. Pictures are fetched one step ahead.
 */
export function Slideshow({ items, rotate, seconds, label }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const calm = useCalm();
  const [at, setAt] = useState(0);
  const [running, setRunning] = useState<boolean | null>(null);
  const [held, setHeld] = useState(false);
  const [seen, setSeen] = useState(false);
  /** Said aloud only after somebody pressed a button, never while it goes on by itself. */
  const [told, setTold] = useState(false);
  const from = useRef<{ x: number; y: number; at: number } | null>(null);
  const count = items.length;
  const wanted = running ?? (rotate && !calm);
  const playing = wanted && !held && seen && count > 1;

  const step = useCallback((by: number) => setAt((now) => (now + by + count) % count), [count]);
  const byHand = (by: number) => {
    setTold(true);
    step(by);
  };

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setSeen(entry?.isIntersecting ?? false), { threshold: 0.35 });
    if (box.current) observer.observe(box.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => step(1), seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [playing, at, seconds, step]);

  const item = items[at];
  if (!item) return null;
  const next = (at + 1) % count;
  const near = new Set([at, next, (at - 1 + count) % count]);

  return (
    <div
      ref={box} role="group" aria-roledescription="slideshow" aria-label={label} className="show" data-playing={playing || undefined}
      onPointerEnter={(event) => event.pointerType === "mouse" && setHeld(true)} onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)} onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setHeld(false)}
    >
      <div
        className="show-stage" data-tilt="deep"
        onPointerDown={(event) => {
          if (event.isPrimary) from.current = { x: event.clientX, y: event.clientY, at: event.timeStamp };
        }}
        onPointerUp={(event) => {
          const start = from.current;
          from.current = null;
          if (!start) return;
          const x = event.clientX - start.x;
          const fast = Math.abs(x) / Math.max(1, event.timeStamp - start.at) > 0.3;
          if (Math.abs(x) > Math.abs(event.clientY - start.y) && (Math.abs(x) > 60 || (fast && Math.abs(x) > 20))) byHand(x < 0 ? 1 : -1);
        }}
        onPointerCancel={() => { from.current = null; }}
      >
        <div className="show-main">
          {items.map((picture, i) => near.has(i) && (
            <div key={picture.id} className="show-slide" data-on={i === at || undefined} aria-hidden={i !== at}>
              <Photo photo={picture.image} alt={i === at ? picture.caption : ""} fill draggable={false} sizes="(min-width: 64rem) 38vw, 88vw" className="object-cover object-top" />
            </div>
          ))}
        </div>
        <div className="show-next" aria-hidden="true">
          {items.map((picture, i) => (i === next || i === at) && count > 1 && (
            <div key={picture.id} className="show-slide" data-on={i === next || undefined}><Photo photo={picture.image} alt="" fill draggable={false} sizes="16vw" className="object-cover object-top" /></div>
          ))}
        </div>
      </div>

      <div className="show-words">
        <p className="text-muted caption tabular-nums">{at + 1} / {count}<span className="mx-3" aria-hidden="true">·</span>{galleryCategories[item.occasion]}</p>
        <p aria-live={told ? "polite" : "off"} className="display-3 mt-3 min-h-[2.3em] font-serif max-w-[16em]">{item.caption}{item.placeholder && <span className="text-muted caption mt-2 block font-sans">Sample photograph</span>}</p>
        <ButtonLink href={bookingWith(item)} className="mt-6">Have this made for you</ButtonLink>
        <div className="mt-8 flex items-center gap-2">
          <IconButton framed label="Previous design" onClick={() => byHand(-1)}><ArrowIcon className="size-5 rotate-180" /></IconButton>
          <IconButton framed label="Next design" onClick={() => byHand(1)}><ArrowIcon /></IconButton>
          <IconButton label={wanted ? "Stop the slideshow" : "Start the slideshow"} onClick={() => setRunning(!wanted)}>{wanted ? <PauseIcon /> : <PlayIcon />}</IconButton>
          <span aria-hidden="true" className="show-time"><span key={`${at}${playing}`} style={{ animationDuration: `${seconds}s` }} /></span>
        </div>
      </div>
    </div>
  );
}
