"use client";

import { useRef } from "react";
import { IconButton } from "@/components/ui/icon-button";
import { ArrowIcon } from "@/components/ui/icons";

/** Sideways strip using native scrolling: swipe, trackpad, keyboard or buttons. */
export function GalleryStrip({ label, children }: { label: string; children: React.ReactNode }) {
  const strip = useRef<HTMLUListElement>(null);

  const move = (direction: 1 | -1) => {
    const list = strip.current;
    const step = list?.firstElementChild?.getBoundingClientRect().width ?? 320;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list?.scrollBy({ left: direction * (step + 24), behavior: reduced ? "auto" : "smooth" });
  };

  return (
    <>
      <ul
        ref={strip}
        tabIndex={0}
        aria-label={label}
        className="flex snap-x snap-mandatory scroll-px-(--gutter) gap-6 overflow-x-auto px-(--gutter) pb-2 [scrollbar-width:none]"
      >
        {children}
      </ul>
      <div className="wrap mt-6 flex gap-3">
        <IconButton framed label="Previous pictures" onClick={() => move(-1)}>
          <ArrowIcon className="size-5 rotate-180" />
        </IconButton>
        <IconButton framed label="Next pictures" onClick={() => move(1)}>
          <ArrowIcon />
        </IconButton>
      </div>
    </>
  );
}
