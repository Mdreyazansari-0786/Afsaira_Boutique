"use client";

import { useSyncExternalStore } from "react";
import { palette } from "@/config/palette";
import { THEME_KEY } from "@/lib/head-script";

export type Theme = "light" | "dark";
const root = () => document.documentElement;
const current = (): Theme => (root().dataset.theme === "dark" ? "dark" : "light");

function apply(theme: Theme) {
  root().dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? palette.aubergine : palette.ivory);
}

/** The visitor changed the theme in another tab of this website. */
function followOtherTab({ key, newValue }: StorageEvent) {
  if (key === THEME_KEY) apply(newValue === "dark" ? "dark" : "light");
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(root(), { attributeFilter: ["data-theme"] });
  window.addEventListener("storage", followOtherTab);
  return () => {
    observer.disconnect();
    window.removeEventListener("storage", followOtherTab);
  };
}

/** The theme in use. Light Beige until the visitor chooses otherwise. */
export const useTheme = () => useSyncExternalStore(subscribe, current, () => "light" as Theme);

export function setTheme(theme: Theme) {
  if (theme === current()) return;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage can be blocked; the theme still changes for this visit.
  }
  if (!document.startViewTransition || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return apply(theme);
  // Rejected when the browser skips the fade, for example in a hidden tab. The theme changes all the same.
  document.startViewTransition(() => apply(theme)).ready.catch(() => {});
}
