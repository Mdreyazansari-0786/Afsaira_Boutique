"use client";

import { useEffect } from "react";

/**
 * Anything marked data-tilt leans towards the mouse in 3D (data-tilt="deep"
 * leans further). One listener serves the whole site; CSS does the drawing.
 * Touch screens and visitors who prefer reduced motion are left alone.
 */
export function TiltEffects() {
  useEffect(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    let current: HTMLElement | null = null;

    const reset = () => {
      current?.removeAttribute("data-tilting");
      ["--rx", "--ry"].forEach((name) => current?.style.removeProperty(name));
      current = null;
    };

    const onMove = (event: PointerEvent) => {
      const el = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-tilt], [data-emblem]") : null;
      if (el !== current) reset();
      if (!el) return;
      current = el;
      const box = el.getBoundingClientRect();
      const x = Math.min(Math.max((event.clientX - box.left) / box.width, 0), 1);
      const y = Math.min(Math.max((event.clientY - box.top) / box.height, 0), 1);
      const reach = "emblem" in el.dataset ? 50 : el.dataset.tilt === "deep" ? 22 : 11;
      el.setAttribute("data-tilting", "");
      el.style.setProperty("--ry", `${((x - 0.5) * reach).toFixed(2)}deg`);
      el.style.setProperty("--rx", `${((0.5 - y) * reach).toFixed(2)}deg`);
      el.style.setProperty("--gx", `${(x * 100).toFixed(1)}%`);
      el.style.setProperty("--gy", `${(y * 100).toFixed(1)}%`);
    };

    document.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", reset);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", reset);
      reset();
    };
  }, []);

  return null;
}
