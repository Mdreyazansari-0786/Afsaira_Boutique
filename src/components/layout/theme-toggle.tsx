"use client";

import { IconButton } from "@/components/ui/icon-button";
import { MoonIcon, SunIcon } from "@/components/ui/icons";
import { setTheme, useTheme, type Theme } from "@/lib/theme";

/** In the header: one button that changes between the two themes. */
export function ThemeToggle() {
  const dark = useTheme() === "dark";
  return (
    <IconButton label="Dark theme" aria-pressed={dark} title={dark ? "Change to Light Beige" : "Change to Dark"} onClick={() => setTheme(dark ? "light" : "dark")}>
      <span className="col-start-1 row-start-1 transition-[opacity,rotate] duration-(--state) ease-out dark:rotate-45 dark:opacity-0">
        <MoonIcon />
      </span>
      <span className="col-start-1 row-start-1 -rotate-45 opacity-0 transition-[opacity,rotate] duration-(--state) ease-out dark:rotate-0 dark:opacity-100">
        <SunIcon />
      </span>
    </IconButton>
  );
}

const themes: [Theme, string, string][] = [["light", "Light Beige", "bg-ivory"], ["dark", "Dark", "bg-espresso"]];

/** In the menu and the footer: both themes by name. */
export function ThemeChoice({ className = "" }: { className?: string }) {
  const theme = useTheme();
  return (
    <div role="group" aria-label="Theme" className={`flex flex-wrap gap-x-7 ${className}`}>
      {themes.map(([id, name, swatch]) => (
        <button key={id} type="button" aria-pressed={theme === id} onClick={() => setTheme(id)} className="group inline-flex min-h-11 cursor-pointer items-center gap-2.5">
          <span aria-hidden="true" className={`border-champagne size-4 border ${swatch}`} />
          <span className="stitch-link" data-on={theme === id ? "" : undefined}>{name}</span>
        </button>
      ))}
    </div>
  );
}
