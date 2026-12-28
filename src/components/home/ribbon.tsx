"use client";

import { categories, categoryIds } from "@/content/categories";
import { useFilms } from "@/lib/film";

/** The names of the categories on a ribbon that runs on without end. The same names are links right below. */
export function Ribbon() {
  const running = useFilms();
  return (
    <div aria-hidden="true" className="ribbon on-wine" data-running={running || undefined}>
      <div className="ribbon-run">
        {[0, 1].map((half) => (
          <span key={half}>{categoryIds.map((id) => <span key={id} className="ribbon-word">{categories[id].name}</span>)}</span>
        ))}
      </div>
    </div>
  );
}
