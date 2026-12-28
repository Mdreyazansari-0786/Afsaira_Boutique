"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { IconButton } from "@/components/ui/icon-button";
import { ArrowIcon } from "@/components/ui/icons";
import { TextLink } from "@/components/ui/text-link";
import { categories, categoryIds } from "@/content/categories";
import { categoryPhotos, runway } from "@/content/home";
import { prefersCalm } from "@/lib/calm";

/**
 * The ten categories on a runway: panels that stand at an angle at the edges of
 * the screen and turn to face you in the middle. Scrolling sideways is the
 * browser's own, and the turning is CSS that follows it, so nothing runs in between.
 */
export function Runway() {
  const list = useRef<HTMLUListElement>(null);
  const move = (by: 1 | -1) => {
    const step = list.current?.firstElementChild?.getBoundingClientRect().width ?? 320;
    list.current?.scrollBy({ left: by * step * 1.2, behavior: prefersCalm() ? "auto" : "smooth" });
  };
  return (
    <section id="collection" className="scroll-mt-16 overflow-x-clip pt-section">
      <div className="wrap flex flex-wrap items-end justify-between gap-x-column gap-y-5">
        <h2 data-lines className="display-1">{runway.title}</h2>
        <div className="flex items-center gap-6 pb-2">
          <TextLink href={runway.link.href}>{runway.link.label}</TextLink>
          <div className="hidden gap-2 sm:flex">
            <IconButton framed label="Earlier categories" onClick={() => move(-1)}><ArrowIcon className="size-5 rotate-180" /></IconButton>
            <IconButton framed label="More categories" onClick={() => move(1)}><ArrowIcon /></IconButton>
          </div>
        </div>
      </div>
      <ul ref={list} aria-label="Categories" tabIndex={0} className="runway">
        {categoryIds.map((id) => {
          const photo = categoryPhotos[id];
          return (
            <li key={id} className="runway-panel">
              <Link href={`/shop/${id}`} className="group block">
                <span className="runway-photo">
                  <Image src={photo.image} alt="" fill sizes="(min-width: 64rem) 25vw, 68vw" placeholder="blur" className="object-cover" style={{ objectPosition: photo.position }} />
                </span>
                <span className="mt-4 block font-serif text-3xl leading-none"><span className="stitch-link">{categories[id].name}</span></span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
