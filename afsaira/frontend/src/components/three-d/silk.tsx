"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { Cloth } from "@/components/ui/cloth";
import { useCalm } from "@/lib/calm";
import { canDraw } from "./can-draw";

const SilkCanvas = dynamic(() => import("./silk-canvas"), { ssr: false });

/**
 * A length of silk behind the words. The photograph is there from the start; the
 * moving one is fetched when the band comes near, fades in over it, and stops
 * drawing as soon as it is out of sight.
 */
export function Silk() {
  const box = useRef<HTMLDivElement>(null);
  const calm = useCalm();
  const [near, setNear] = useState(false);
  const [state, setState] = useState<"photo" | "loading" | "live" | "failed">("photo");

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      const here = entry?.isIntersecting ?? false;
      setNear(here);
      if (here) setState((now) => (now === "photo" && !calm ? (canDraw() ? "loading" : "failed") : now));
    }, { rootMargin: "25% 0px" });
    if (box.current) observer.observe(box.current);
    return () => observer.disconnect();
  }, [calm]);

  const fail = useCallback(() => setState("failed"), []);
  const ready = useCallback(() => setState((now) => (now === "loading" ? "live" : now)), []);
  return (
    <div ref={box} aria-hidden="true" className="silk" data-state={state}>
      <Cloth kind="silk" />
      {!calm && (state === "loading" || state === "live") && <div className="silk-canvas"><SilkCanvas active={near} onReady={ready} onFail={fail} /></div>}
    </div>
  );
}
