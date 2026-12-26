"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";

const SilkCanvas = dynamic(() => import("@/components/three/silk-canvas"), { ssr: false });

type NavigatorHints = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
};

function canRunSilk() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const nav = navigator as NavigatorHints;
  if (nav.connection?.saveData) return false;
  if ((nav.deviceMemory ?? 8) < 4 || (nav.hardwareConcurrency ?? 8) < 4) return false;
  try {
    return Boolean(document.createElement("canvas").getContext("webgl2"));
  } catch {
    return false;
  }
}

type Mode = "still" | "light" | "full";

/**
 * Shows the still picture (children) at once, then fades to live 3D silk when
 * the page has finished loading and the device can handle it.
 */
export function HeroSilk({ children }: { children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<Mode>("still");
  const [ready, setReady] = useState(false);
  const [onScreen, setOnScreen] = useState(true);

  useEffect(() => {
    let timer = 0;
    const begin = () => {
      const run = () => {
        if (canRunSilk()) setMode(window.innerWidth < 1024 ? "light" : "full");
      };
      timer = window.setTimeout(run, 300);
    };
    if (document.readyState === "complete") begin();
    else window.addEventListener("load", begin, { once: true });

    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry?.isIntersecting ?? true));
    if (root.current) observer.observe(root.current);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("load", begin);
      observer.disconnect();
    };
  }, []);

  const handleReady = useCallback(() => setReady(true), []);
  const handleFail = useCallback(() => {
    setReady(false);
    setMode("still");
  }, []);

  return (
    <div ref={root} aria-hidden="true" data-silk={ready ? "live" : "still"} className="absolute inset-0 portrait:bottom-auto portrait:h-[44svh] sm:portrait:h-[58svh]">
      <div className={`absolute inset-0 transition-opacity duration-700 ease-out ${ready ? "opacity-0" : ""}`}>
        {children}
      </div>
      {mode !== "still" && (
        <div className={`absolute inset-0 transition-opacity duration-700 ease-out ${ready ? "" : "opacity-0"}`}>
          <SilkCanvas active={onScreen} light={mode === "light"} onReady={handleReady} onFail={handleFail} />
        </div>
      )}
    </div>
  );
}
