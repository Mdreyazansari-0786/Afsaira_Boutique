"use client";

import Link from "next/link";
import { Photo } from "@/components/ui/photo";
import type { Photograph } from "@/content/gallery";
import { useFilms } from "@/lib/film";
import { away, useTurning } from "@/lib/turning";

export type Look = { id: string; href: string; name: string; image: Photograph };

/** Pieces from the shop turning past in the corner of the opening film, one behind the other. The film's pause button stops them too. */
export function HeroLooks({ looks }: { looks: Look[] }) {
  const running = useFilms();
  const { box, at, bind } = useTurning<HTMLDivElement>({ count: looks.length, seconds: 3.6, on: running });
  const now = looks[at];
  if (!now) return null;
  return (
    <div ref={box} {...bind} className="looks">
      <div className="looks-stage">
        {looks.map((look, i) => {
          const o = away(i, at, looks.length);
          return (
            <div key={look.id} className="look" data-hold={o === 0 || undefined} data-far={Math.abs(o) > 1 || undefined} style={{ "--o": o } as React.CSSProperties} aria-hidden="true">
              <Photo photo={look.image} alt="" fill sizes="17rem" className="object-cover" />
            </div>
          );
        })}
      </div>
      <Link href={now.href} data-hold className="look-name">
        <span key={now.id} className="look-word">{now.name}</span>
      </Link>
    </div>
  );
}
