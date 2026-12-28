"use client";

import { useRef, useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { TextButton } from "@/components/ui/text-link";
import { IconButton } from "@/components/ui/icon-button";
import { ArrowIcon } from "@/components/ui/icons";
import { Photo } from "@/components/ui/photo";
import type { GalleryItem } from "@/content/gallery";
import { galleryCategories, galleryCategoryIds, type GalleryCategory } from "@/content/gallery-occasions";
import { bookingWith } from "./slideshow";

type Filter = GalleryCategory | "All";

/** Filterable pictures. Selecting one opens it full screen, with arrow keys to move. */
export function GalleryGrid({ items }: { items: GalleryItem[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [filter, setFilter] = useState<Filter>("All");
  const [index, setIndex] = useState(0);
  /** The picture that has finished loading in the viewer. */
  const [ready, setReady] = useState("");

  const used = galleryCategoryIds.filter((id) => items.some((item) => item.occasion === id));
  const shown = filter === "All" ? items : items.filter((item) => item.occasion === filter);
  const current = shown[index];

  const open = (i: number) => {
    setIndex(i);
    dialog.current?.showModal();
  };
  const move = (step: number) => setIndex((i) => (i + step + shown.length) % shown.length);

  return (
    <>
      <div role="group" aria-label="Kind of outfit" className="shop-rail">
        <div className="flex w-max gap-7 px-(--gutter)">{(["All", ...used] as const).map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={filter === name}
            onClick={() => {
              setFilter(name);
              setIndex(0);
            }}
            className="rail-link cursor-pointer"
          >
            {name === "All" ? "Everything" : galleryCategories[name]}
          </button>
        ))}</div>
      </div>
      <p aria-live="polite" className="text-muted mt-5">
        {shown.length} {shown.length === 1 ? "picture" : "pictures"}
      </p>

      {shown.length === 0 && (
        <EmptyState title="Nothing here yet" text={`There are no ${filter === "All" ? "" : `${galleryCategories[filter]} `}pictures in the gallery at the moment.`} className="mt-10">
          {filter === "All"
            ? <ButtonLink href="/custom-stitching">Describe your own idea</ButtonLink>
            : <TextButton onClick={() => setFilter("All")}>Show all pictures</TextButton>}
        </EmptyState>
      )}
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
                {item.placeholder && <Badge>Sample</Badge>}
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
        className="on-wine lightbox m-0 h-dvh max-h-none w-screen max-w-none"
      >
        {current && (
          <div className="flex h-full flex-col">
            <div className="wrap flex h-18 shrink-0 items-center justify-between">
              <p className="text-muted">{index + 1} of {shown.length}</p>
              <TextButton onClick={() => dialog.current?.close()}>Close</TextButton>
            </div>
            <div className="relative mx-(--gutter) min-h-0 flex-1">
              {/* The blurred preview shows at once while the full picture loads */}
              <Photo
                key={current.id}
                photo={current.image}
                alt=""
                onLoad={() => setReady(current.id)}
                fill
                blur
                sizes="(min-width: 64rem) 48rem, 92vw"
                style={{ objectFit: "contain" }}
              />
              {ready !== current.id && <p role="status" className="bg-page caption absolute bottom-3 left-1/2 -translate-x-1/2 px-4 py-2">Loading picture…</p>}
            </div>
            <div className="wrap flex shrink-0 flex-wrap items-center justify-between gap-x-6 gap-y-3 py-6">
              <p aria-live="polite">
                {current.caption}
                {current.placeholder && <span className="text-muted block caption">Sample photograph, not AFSAIRA work</span>}
              </p>
              <div className="flex items-center gap-3">
                <ButtonLink href={bookingWith(current)} size="small" className="mr-2">Have this made</ButtonLink>
                <IconButton framed label="Previous picture" onClick={() => move(-1)}>
                  <ArrowIcon className="size-5 rotate-180" />
                </IconButton>
                <IconButton framed label="Next picture" onClick={() => move(1)}>
                  <ArrowIcon />
                </IconButton>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </>
  );
}
