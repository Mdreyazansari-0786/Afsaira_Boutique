"use client";

import { useSyncExternalStore } from "react";
import { onCalmChange, prefersCalm } from "./calm";

type NavigatorHints = Navigator & { connection?: { saveData?: boolean } };

/** The browser's guess at the speed of the line is left out: it is often wrong, and kept the films from running. */
const current = () => !prefersCalm() && !(navigator as NavigatorHints).connection?.saveData;

/** Whether films run: always, except where the device asks for less movement or for saving data. */
export const useFilms = () => useSyncExternalStore(onCalmChange, current, () => false);

let asked = false;
const listeners = new Set<() => void>();
function listen(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}
/** On a device that asks for less movement, the visitor can still start the opening film. */
export const askForFilm = (wanted: boolean) => {
  asked = wanted;
  listeners.forEach((listener) => listener());
};
export const useAsked = () => useSyncExternalStore(listen, () => asked, () => false);

/** Whether this device keeps films still. The server cannot know, so it says no. */
export const useStillDevice = () => useSyncExternalStore(onCalmChange, () => !current(), () => false);
