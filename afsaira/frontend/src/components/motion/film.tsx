"use client";

import { getImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";
import type { Photograph } from "@/content/gallery";
import { useAsked, useFilms } from "@/lib/film";

/** A picture from this project goes through the resizer. One that Cloudinary made has its size already. */
const picture = ({ src, width, height }: Photograph) => ({ src, width, height, unoptimized: src.startsWith("http") });

/** The opening film starts almost at once: its still picture and the words are there before it. */
const SETTLE = 250;
/** A film that did not arrive is asked for again, this many times. */
const TRIES = 4;
const UPRIGHT = "(orientation: portrait)";

type Props = {
  /** Addresses of the film files. `tall` is for screens held upright. */
  src: { wide: string; tall?: string };
  /** The film's first picture, shown until it runs. */
  still: { wide: Photograph; tall?: Photograph; alt: string };
  sizes: string;
  /** For the film at the top of the page: its still picture is the first thing to load. */
  first?: boolean;
};

/**
 * A silent film that behaves like a photograph. The still picture is there at
 * once; the film is fetched when it comes near the screen and fades in over the
 * picture. The opening film does not wait for the rest of the page. A film has no
 * controls and runs without end while it is on the screen. It stays a picture
 * only where the visitor's device asks for less movement or for saving data; the
 * opening film then has a button (components/home/play-film.tsx).
 *
 * A parent marked data-film-area is watched in place of the film itself, and
 * carries data-near while it is close to the screen.
 */
export function Film({ src, still, sizes, first }: Props) {
  const allowed = useFilms();
  const asked = useAsked();
  const running = allowed || (first === true && asked);
  const tries = useRef(0);
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [near, setNear] = useState(false);
  const [upright, setUpright] = useState(false);
  const [live, setLive] = useState(false);
  const file = (upright && src.tall) || src.wide;

  useEffect(() => {
    const screen = window.matchMedia(UPRIGHT);
    const turn = () => setUpright(screen.matches);
    turn();
    screen.addEventListener("change", turn);
    return () => screen.removeEventListener("change", turn);
  }, []);

  useEffect(() => {
    const element = frame.current?.closest<HTMLElement>("[data-film-area]") ?? frame.current;
    if (!element) return;
    let observer: IntersectionObserver | undefined;
    let timer: number | undefined;
    const begin = () => {
      observer = new IntersectionObserver(([entry]) => {
        const here = entry?.isIntersecting ?? false;
        element.toggleAttribute("data-near", here);
        setNear(here);
      }, { rootMargin: first ? "0px" : "40% 0px" });
      observer.observe(element);
    };
    if (first) timer = window.setTimeout(begin, SETTLE);
    else if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });
    return () => {
      window.removeEventListener("load", begin);
      window.clearTimeout(timer);
      observer?.disconnect();
    };
  }, [first]);

  /** Once fetched it stays, so that scrolling back never loads it again. */
  const [wanted, setWanted] = useState(false);
  if (near && running && !wanted) setWanted(true);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    if (!near || !running) return element.pause();
    const play = () => {
      if (element.paused && !document.hidden) element.play().catch(() => {});
    };
    play();
    // Browsers stop films by themselves, for example in a tab that is not looked at
    element.addEventListener("pause", play);
    document.addEventListener("visibilitychange", play);
    // One that saves battery may refuse until the visitor touches the page
    window.addEventListener("pointerup", play);
    window.addEventListener("keydown", play);
    return () => {
      element.removeEventListener("pause", play);
      document.removeEventListener("visibilitychange", play);
      window.removeEventListener("pointerup", play);
      window.removeEventListener("keydown", play);
    };
  }, [near, running, wanted, file]);

  const again = () => {
    setLive(false);
    if (tries.current >= TRIES) return;
    tries.current += 1;
    window.setTimeout(() => {
      video.current?.load();
      video.current?.play().catch(() => {});
    }, 1500 * tries.current);
  };

  const common = { alt: still.alt, sizes, quality: 75 };
  const { props: wide } = getImageProps({ ...common, ...picture(still.wide), ...(first ? { fetchPriority: "high" as const, loading: "eager" as const } : {}) });
  const tall = still.tall && getImageProps({ ...common, ...picture(still.tall) }).props;

  return (
    <div ref={frame} data-film={live ? "live" : "still"} className="film">
      <picture>
        {tall && <source media={UPRIGHT} srcSet={tall.srcSet} sizes={sizes} width={tall.width} height={tall.height} />}
        {/* eslint-disable-next-line jsx-a11y/alt-text -- the text is in `wide` */}
        <img {...wide} />
      </picture>
      {wanted && (
        <video key={file} ref={video} src={file} muted loop playsInline disablePictureInPicture preload="auto" aria-hidden="true" tabIndex={-1} onPlaying={() => setLive(true)} onEmptied={() => setLive(false)} onError={again} />
      )}
    </div>
  );
}
