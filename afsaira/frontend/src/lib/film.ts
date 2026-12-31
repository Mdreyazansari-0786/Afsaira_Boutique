"use client";

import { useSyncExternalStore } from "react";
import { onCalmChange, prefersCalm } from "./calm";

type NavigatorHints = Navigator & { connection?: { saveData?: boolean; effectiveType?: string } };

function current() {
  const { connection } = navigator as NavigatorHints;
  return !prefersCalm() && !connection?.saveData && !/2g/.test(connection?.effectiveType ?? "");
}

/** Whether films run: always, except where the device asks for less movement or for saving data. */
export const useFilms = () => useSyncExternalStore(onCalmChange, current, () => false);
