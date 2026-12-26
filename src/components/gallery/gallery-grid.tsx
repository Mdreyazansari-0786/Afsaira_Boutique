"use client";

import { useRef, useState } from "react";
import { ArrowIcon } from "@/components/ui/icons";
import { Photo } from "@/components/ui/photo";
import type { GalleryItem } from "@/content/gallery";
import { occasions, type Occasion } from "@/content/gallery-occasions";

type Filter = Occasion | "All";

const iconButton =
  "grid size-12 cursor-pointer place-items-center border border-current transition-transform duration-150 ease-out active:scale-95";

/** Filterable pictures. Selecting one opens it full screen, with arrow keys to move. */
export function GalleryGrid({ items }: { items: GalleryItem[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [filter, setFilter] = useState<Filter>("All");
  const [index, setIndex] = useState(0);

  const shown = filter === "All" ? items : items.filter((item) => item.occasion === filter);
  const current = shown[index];

  const open = (i: number) => {
    setIndex(i);
    dialog.current?.showModal();
  };
  const move = (step: number) => setIndex((i) => (i + step + shown.length) % shown.length);

  return (
    <>
      <div role="group" aria-label="Filter by occasion" className="flex flex-wrap gap-2">
        {(["All", ...occasions] as const).map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={filter === name}
            onClick={() => {
              setFilter(name);
              setIndex(0);
            }}
            className="border-line aria-pressed:bg-accent aria-pressed:text-on-accent aria-pressed:border-accent min-h-11 cursor-pointer border px-5 transition-[background-color,color,transform] duration-150 ease-out active:scale-97 hoverable:hover:border-accent"
          >
            {name}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="text-muted mt-5">
        {shown.length} {shown.length === 1 ? "picture" : "pictures"}
      </p>

      <ul className="mt-8 gap-6 sm:columns-2 lg:columns-3 lg:gap-8">
        {shown.map((item, i) => (
          <li key={item.id} className="mb-10 break-inside-avoid">
            <button type="button" onClick={() => open(i)} className="group block w-full cursor-zoom-in text-left">
              <span data-tilt="card" className="block overflow-hidden">
                <Photo
                  photo={item.image}
                  alt=""
                  loading={i < 3 ? "eager" : "lazy"}
                  sizes="(min-width: 64rem) 31vw, (min-width: 40rem) 46vw, 92vw"
                  className="w-full transition-transform duration-700 ease-out hoverable:group-hover:scale-[1.03]"
                />
              </span>
              <span className="mt-3 flex flex-wrap items-center justify-between gap-2">
                {item.caption}
                {item.placeholder && <span className="placeholder-tag text-muted">Sample</span>}
              </span>
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialog}
        aria-label="Picture viewer"
        onKeyDown={(event) => {
          if (event.key === "ArrowRight") move(1);
          if (event.key === "ArrowLeft") move(-1);
        }}
        className="on-espresso lightbox m-0 h-dvh max-h-none w-screen max-w-none"
      >
        {current && (
          <div className="flex h-full flex-col">
            <div className="wrap flex h-18 shrink-0 items-center justify-between">
              <p className="text-muted">{index + 1} of {shown.length}</p>
              <button type="button" onClick={() => dialog.current?.close()} className="min-h-11 cursor-pointer">
                <span className="stitch-link" data-on="">Close</span>
              </button>
            </div>
            <div className="relative mx-(--gutter) min-h-0 flex-1">
              {/* The blurred preview shows at once while the full picture loads */}
              <Photo
                key={current.id}
                photo={current.image}
                alt=""
                fill
                blur
                sizes="(min-width: 64rem) 48rem, 92vw"
                style={{ objectFit: "contain" }}
              />
            </div>
            <div className="wrap flex shrink-0 items-center justify-between gap-6 py-6">
              <p aria-live="polite">
                {current.caption}
                {current.placeholder && <span className="text-muted block text-[0.9375rem]">Sample photograph, not AFSAIRA work</span>}
              </p>
              <div className="flex gap-3">
                <button type="button" aria-label="Previous picture" onClick={() => move(-1)} className={iconButton}>
                  <ArrowIcon className="size-5 rotate-180" />
                </button>
                <button type="button" aria-label="Next picture" onClick={() => move(1)} className={iconButton}>
                  <ArrowIcon />
                </button>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
