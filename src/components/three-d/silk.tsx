"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import { Cloth } from "@/components/ui/cloth";
import { useCalm } from "@/lib/calm";

const SilkCanvas = dynamic(() => import("./silk-canvas"), { ssr: false });

type NavigatorHints = Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
/** Phones, small machines and visitors who save data keep the photograph. */
const canDraw = () => {
  const { connection, deviceMemory = 8 } = navigator as NavigatorHints;
  if (connection?.saveData || deviceMemory < 4 || !window.matchMedia("(min-width: 48rem)").matches) return false;
  try {
    const context = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
};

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
