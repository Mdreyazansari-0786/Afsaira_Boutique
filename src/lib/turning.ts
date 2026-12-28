"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Options = { count: number; seconds: number; on: boolean };

/**
 * A row of pictures that goes on by itself while it is on the screen. It waits
 * while the mouse is over a part marked data-hold or somebody tabs through it,
 * and goes on afterwards. Spread `bind` on the element around it.
 */
export function useTurning<T extends HTMLElement>({ count, seconds, on }: Options) {
  const box = useRef<T>(null);
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  const [seen, setSeen] = useState(false);
  const from = useRef<{ x: number; y: number; at: number } | null>(null);
  const playing = on && !held && seen && count > 1;
  const step = useCallback((by: number) => setAt((now) => (now + by + count) % count), [count]);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => setSeen(entry?.isIntersecting ?? false), { threshold: 0.25 });
    if (box.current) observer.observe(box.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => step(1), seconds * 1000);
    return () => window.clearTimeout(timer);
  }, [playing, at, seconds, step]);

  const bind = {
    onPointerOver: (event: React.PointerEvent) => event.pointerType === "mouse" && setHeld(event.target instanceof Element && event.target.closest("[data-hold]") !== null),
    onPointerLeave: () => setHeld(false),
    onFocus: (event: React.FocusEvent) => event.target.matches(":focus-visible") && setHeld(true),
    onBlur: () => setHeld(false),
  };
  /** Swiping, for the part that shows the pictures. */
  const swipe = {
    onPointerDown: (event: React.PointerEvent) => {
      if (event.isPrimary) from.current = { x: event.clientX, y: event.clientY, at: event.timeStamp };
    },
    onPointerUp: (event: React.PointerEvent) => {
      const start = from.current;
      from.current = null;
      if (!start) return;
      const x = event.clientX - start.x;
      const fast = Math.abs(x) / Math.max(1, event.timeStamp - start.at) > 0.3;
      if (Math.abs(x) > Math.abs(event.clientY - start.y) && (Math.abs(x) > 60 || (fast && Math.abs(x) > 20))) step(x < 0 ? 1 : -1);
    },
    onPointerCancel: () => {
      from.current = null;
    },
  };
  return { box, at, setAt, step, playing, bind, swipe };
}

/** How far picture `i` stands from the one in the middle, the short way round: -2, -1, 0, 1, 2 … */
export function away(i: number, at: number, count: number) {
  const gap = (((i - at) % count) + count) % count;
  return gap > count / 2 ? gap - count : gap;
}
