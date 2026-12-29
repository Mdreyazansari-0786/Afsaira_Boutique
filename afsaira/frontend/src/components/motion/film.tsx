"use client";

import { getImageProps } from "next/image";
import { useEffect, useRef, useState } from "react";
import { IconButton } from "@/components/ui/icon-button";
import { PauseIcon, PlayIcon } from "@/components/ui/icons";
import type { Photograph } from "@/content/gallery";
import { setFilms, useFilms } from "@/lib/film";

/** A picture from this project goes through the resizer. One that Cloudinary made has its size already. */
const picture = ({ src, width, height }: Photograph) => ({ src, width, height, unoptimized: src.startsWith("http") });

/** The opening film lets the page settle first, so that the words are never held up by it. */
const SETTLE = 1200;
/** On a first visit the logo opens the page, and the film waits behind it. */
const AFTER_LOGO = 2800;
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
 * once; the film is fetched when it comes near the screen, after the page itself
 * has loaded, and fades in over the picture. It rests while it is out of sight,
 * and stays a picture for visitors who prefer less movement or are saving data.
 *
 * A parent marked data-film-area is watched in place of the film itself, and
 * carries data-near while it is close to the screen.
 */
export function Film({ src, still, sizes, first }: Props) {
  const running = useFilms();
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
    const wait = () => {
      timer = window.setTimeout(begin, !first ? 0 : document.documentElement.dataset.intro ? AFTER_LOGO : SETTLE);
    };
    if (document.readyState === "complete") wait();
    else window.addEventListener("load", wait, { once: true });
    return () => {
      window.removeEventListener("load", wait);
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
    // A browser may refuse, for example to save battery. The still picture remains.
    if (!near || !running) return element.pause();
    const play = () => {
      if (element.paused && !document.hidden) element.play().catch(() => {});
    };
    play();
    // Browsers stop films by themselves, for example in a tab that is not looked at
    element.addEventListener("pause", play);
    document.addEventListener("visibilitychange", play);
    return () => {
      element.removeEventListener("pause", play);
      document.removeEventListener("visibilitychange", play);
    };
  }, [near, running, wanted, file]);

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
        <video key={file} ref={video} src={file} muted loop playsInline disablePictureInPicture preload="auto" aria-hidden="true" tabIndex={-1} onPlaying={() => setLive(true)} onEmptied={() => setLive(false)} />
      )}
    </div>
  );
}

/**
 * Stops or starts every film on the website. While they run it is there for the
 * keyboard only; where they do not start by themselves, everybody sees it.
 */
export function FilmButton({ className = "" }: { className?: string }) {
  const running = useFilms();
  return (
    <IconButton label={running ? "Pause the film" : "Play the film"} className={`${className} ${running ? "keys-only" : ""}`} onClick={() => setFilms(!running)}>
      {running ? <PauseIcon /> : <PlayIcon />}
    </IconButton>
  );
}
