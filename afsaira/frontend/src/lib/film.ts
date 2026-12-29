"use client";

import { useSyncExternalStore } from "react";
import { onCalmChange, prefersCalm } from "./calm";

/** What the visitor chose with a pause or play button. Null until they press one. */
let choice: boolean | null = null;
const listeners = new Set<() => void>();

type NavigatorHints = Navigator & { connection?: { saveData?: boolean; effectiveType?: string } };

/** Films start by themselves, except for visitors who prefer less movement or are saving data. */
function current() {
  if (choice !== null) return choice;
  const { connection } = navigator as NavigatorHints;
  return !prefersCalm() && !connection?.saveData && !/2g/.test(connection?.effectiveType ?? "");
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  const stop = onCalmChange(onChange);
  return () => {
    listeners.delete(onChange);
    stop();
  };
}

/** Whether films are running. One choice counts for every film on the website. */
export const useFilms = () => useSyncExternalStore(subscribe, current, () => false);

/** Whether the visitor stopped them. Pictures that only change places go on unless they did. */
export const useStopped = () => useSyncExternalStore(subscribe, () => choice === false, () => false);

export function setFilms(running: boolean) {
  choice = running;
  listeners.forEach((listener) => listener());
}
