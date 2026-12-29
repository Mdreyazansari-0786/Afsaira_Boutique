"use client";

import Link from "next/link";
import { Photo } from "@/components/ui/photo";
import type { Photograph } from "@/content/gallery";
import { useStopped } from "@/lib/film";
import { away, useTurning } from "@/lib/turning";

export type Look = { id: string; href: string; name: string; image: Photograph };

/** Pieces from the shop turning past in the corner of the opening film, one behind the other. */
export function HeroLooks({ looks }: { looks: Look[] }) {
  const stopped = useStopped();
  const { box, at } = useTurning<HTMLDivElement>({ count: looks.length, seconds: 3.6, on: !stopped });
  const now = looks[at];
  if (!now) return null;
  return (
    <div ref={box} className="looks">
      <div className="looks-stage">
        {looks.map((look, i) => {
          const o = away(i, at, looks.length);
          return (
            <div key={look.id} className="look" data-far={Math.abs(o) > 1 || undefined} style={{ "--o": o } as React.CSSProperties} aria-hidden="true">
              <Photo photo={look.image} alt="" fill sizes="17rem" className="object-cover" />
            </div>
          );
        })}
      </div>
      <Link href={now.href} className="look-name">
        <span key={now.id} className="look-word">{now.name}</span>
      </Link>
    </div>
  );
}
