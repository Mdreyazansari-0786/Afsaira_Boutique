"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { useFilms } from "@/lib/film";
import { canDraw } from "./can-draw";

const SequinsCanvas = dynamic(() => import("./sequins-canvas"), { ssr: false });

/** Long after the page itself, so that words, film and buttons never wait for it. */
const LATER = 3200;

/** Sequins floating in front of the opening film. They stop with it, and are left out where they could slow the page. */
export function Sequins() {
  const box = useRef<HTMLDivElement>(null);
  const running = useFilms();
  const [near, setNear] = useState(true);
  const [state, setState] = useState<"off" | "loading" | "live">("off");

  useEffect(() => {
    const timer = window.setTimeout(() => canDraw() && setState("loading"), LATER);
    const observer = new IntersectionObserver(([entry]) => setNear(entry?.isIntersecting ?? false));
    if (box.current) observer.observe(box.current);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, []);
  const fail = useCallback(() => setState("off"), []);
  const ready = useCallback(() => setState("live"), []);
  return (
    <div ref={box} aria-hidden="true" className="sequins" data-live={state === "live" || undefined}>
      {state !== "off" && <SequinsCanvas active={near && running} onReady={ready} onFail={fail} />}
    </div>
  );
}
