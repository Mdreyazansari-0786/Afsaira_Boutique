"use client";

import { useRef, useState } from "react";
import { IconButton } from "@/components/ui/icon-button";
import { ArrowIcon, CloseIcon } from "@/components/ui/icons";
import { Photo } from "@/components/ui/photo";
import { prefersCalm } from "@/lib/calm";
import { views, type ProductPicture } from "@/shared/shop/product";

/**
 * Every view of one piece. The pictures lie side by side and are swiped like any
 * list; a mouse brings the cloth closer where it points. Pressing a picture opens
 * it as large as the screen allows.
 */
export function ProductGallery({ pictures, name }: { pictures: ProductPicture[]; name: string }) {
  const track = useRef<HTMLUListElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [at, setAt] = useState(0);
  const [large, setLarge] = useState<number | null>(null);
  const words = (picture: ProductPicture, i: number) => picture.alt ?? `${name}, ${views[picture.view].toLowerCase()}${picture.view === "other" ? ` ${i + 1}` : ""}`;

  const show = (i: number) => {
    const list = track.current;
    list?.scrollTo({ left: i * list.clientWidth, behavior: prefersCalm() ? "auto" : "smooth" });
  };
  const open = (i: number) => {
    setLarge(i);
    dialog.current?.showModal();
  };
  const step = (by: number) => setLarge((now) => ((now ?? 0) + by + pictures.length) % pictures.length);
  const point = (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType !== "mouse") return;
    const box = event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty("--zx", `${((event.clientX - box.left) / box.width) * 100}%`);
    event.currentTarget.style.setProperty("--zy", `${((event.clientY - box.top) / box.height) * 100}%`);
  };
  const picture = large === null ? null : pictures[large];

  return (
    <div className="views">
      {pictures.length > 1 && (
        <ul className="views-list" aria-label="Views">
          {pictures.map((p, i) => (
            <li key={p.src}>
              <button type="button" aria-current={i === at ? "true" : undefined} aria-label={`Show ${words(p, i)}`} onClick={() => show(i)} className="views-thumb">
                <Photo photo={p} alt="" fill sizes="80px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="views-stage">
        <ul
          ref={track} className="views-track" tabIndex={-1}
          onScroll={(event) => setAt(Math.round(event.currentTarget.scrollLeft / Math.max(1, event.currentTarget.clientWidth)))}
        >
          {pictures.map((p, i) => (
            <li key={p.src} className="views-slide">
              <button type="button" aria-label={`Open ${words(p, i)}, full size`} onClick={() => open(i)} onPointerMove={point} className="views-zoom">
                <Photo photo={p} alt={words(p, i)} fill blur preload={i === 0} fetchPriority={i === 0 ? "high" : undefined} sizes="(min-width: 64rem) 50vw, 100vw" className="object-cover" style={{ objectPosition: p.position }} />
              </button>
            </li>
          ))}
        </ul>
        {pictures.length > 1 && <p aria-live="polite" className="views-count caption"><span className="sr-only">Picture </span>{at + 1} / {pictures.length}</p>}
      </div>

      <dialog
        ref={dialog} aria-label={`${name}, large picture`} onClose={() => setLarge(null)}
        onKeyDown={(event) => event.key === "ArrowRight" ? step(1) : event.key === "ArrowLeft" && step(-1)}
        className="lightbox bg-page text-ink m-0 h-dvh max-h-none w-screen max-w-none"
      >
        {picture && large !== null && (
          <div className="on-espresso flex h-full flex-col">
            <div className="relative min-h-0 flex-1 overflow-auto"><Photo key={picture.src} photo={picture} alt={words(picture, large)} fill sizes="100vw" className="object-contain" /></div>
            <div className="wrap flex items-center justify-between gap-4 py-4">
              <p aria-live="polite" className="caption">{words(picture, large)}</p>
              <div className="flex gap-2">
                {pictures.length > 1 && <><IconButton framed label="Previous picture" onClick={() => step(-1)}><ArrowIcon className="size-5 rotate-180" /></IconButton><IconButton framed label="Next picture" onClick={() => step(1)}><ArrowIcon /></IconButton></>}
                <IconButton framed label="Close" autoFocus onClick={() => dialog.current?.close()}><CloseIcon /></IconButton>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
