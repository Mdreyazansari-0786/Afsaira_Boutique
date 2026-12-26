"use client";

import { useSyncExternalStore } from "react";
import { MoonIcon, SunIcon } from "@/components/ui/icons";
import { THEME_KEY } from "@/lib/head-script";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

const isDark = () => document.documentElement.dataset.theme === "dark";

function toggle() {
  const next = isDark() ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try {
    localStorage.setItem(THEME_KEY, next);
  } catch {
    // Storage can be blocked; the theme still changes for this visit.
  }
}

export function ThemeToggle() {
  const dark = useSyncExternalStore(subscribe, isDark, () => false);

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={dark}
      aria-label="Dark theme"
      className="grid size-11 cursor-pointer place-items-center transition-transform duration-150 ease-out active:scale-95"
    >
      <span className="col-start-1 row-start-1 transition-[opacity,rotate] duration-250 ease-out dark:rotate-45 dark:opacity-0">
        <MoonIcon />
      </span>
      <span className="col-start-1 row-start-1 -rotate-45 opacity-0 transition-[opacity,rotate] duration-250 ease-out dark:rotate-0 dark:opacity-100">
        <SunIcon />
      </span>
    </button>
  );
}
