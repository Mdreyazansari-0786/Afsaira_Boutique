"use client";

import { useRef } from "react";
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

  const button =
    "border-ink grid size-12 cursor-pointer place-items-center border transition-[transform,background-color,color] duration-150 ease-out active:scale-95 hoverable:hover:bg-ink hoverable:hover:text-page";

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
        <button type="button" aria-label="Previous pictures" onClick={() => move(-1)} className={button}>
          <ArrowIcon className="size-5 rotate-180" />
        </button>
        <button type="button" aria-label="Next pictures" onClick={() => move(1)} className={button}>
          <ArrowIcon />
        </button>
      </div>
    </>
  );
}
