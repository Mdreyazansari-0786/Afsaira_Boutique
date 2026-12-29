"use client";

import { useFilms } from "@/lib/film";

/** The names of the categories on a ribbon that runs on without end. The same names are links right below. */
export function Ribbon({ names }: { names: string[] }) {
  const running = useFilms();
  return (
    <div aria-hidden="true" className="ribbon on-wine" data-running={running || undefined}>
      <div className="ribbon-run">
        {[0, 1].map((half) => (
          <span key={half}>{names.map((name) => <span key={name} className="ribbon-word">{name}</span>)}</span>
        ))}
      </div>
    </div>
  );
}
