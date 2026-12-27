"use client";

import { useSyncExternalStore } from "react";

/** What the visitor chose with a pause or play button. Null until they press one. */
let choice: boolean | null = null;
const listeners = new Set<() => void>();
const CALM = "(prefers-reduced-motion: reduce)";

type NavigatorHints = Navigator & { connection?: { saveData?: boolean; effectiveType?: string } };

/** Films start by themselves, except for visitors who prefer less movement or are saving data. */
function current() {
  if (choice !== null) return choice;
  const { connection } = navigator as NavigatorHints;
  return !window.matchMedia(CALM).matches && !connection?.saveData && !/2g/.test(connection?.effectiveType ?? "");
}

function subscribe(onChange: () => void) {
  const calm = window.matchMedia(CALM);
  listeners.add(onChange);
  calm.addEventListener("change", onChange);
  return () => {
    listeners.delete(onChange);
    calm.removeEventListener("change", onChange);
  };
}

/** Whether films are running. One choice counts for every film on the website. */
export const useFilms = () => useSyncExternalStore(subscribe, current, () => false);

export function setFilms(running: boolean) {
  choice = running;
  listeners.forEach((listener) => listener());
}
