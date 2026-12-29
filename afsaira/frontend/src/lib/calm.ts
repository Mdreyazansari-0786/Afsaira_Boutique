"use client";

import { useSyncExternalStore } from "react";

const CALM = "(prefers-reduced-motion: reduce)";

export const prefersCalm = () => window.matchMedia(CALM).matches;

export function onCalmChange(listener: () => void) {
  const query = window.matchMedia(CALM);
  query.addEventListener("change", listener);
  return () => query.removeEventListener("change", listener);
}

/**
 * Whether the visitor prefers less movement. The server cannot know, so the
 * first drawing in the browser says no, like the server's, and the answer
 * follows at once. (Framer Motion's own useReducedMotion answers too early,
 * which React reports as a hydration mismatch.)
 */
export const useCalm = () => useSyncExternalStore(onCalmChange, prefersCalm, () => false);
