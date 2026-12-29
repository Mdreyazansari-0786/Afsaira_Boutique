"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

/** Pages that are ready sooner than this open without any sign of loading. */
const PATIENCE = 150;
const GIVE_UP = 10_000;

/** A gold thread along the top of the screen while a page takes a moment to open. */
export function RouteThread() {
  const here = `${usePathname()}?${useSearchParams()}`;
  const [from, setFrom] = useState<string | null>(null);

  useEffect(() => {
    let timers: number[] = [];
    const clear = () => timers.forEach(window.clearTimeout);
    const onClick = (event: MouseEvent) => {
      if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      if (!link || link.target || link.hasAttribute("download") || link.origin !== location.origin) return;
      if (link.pathname === location.pathname && link.search === location.search) return;
      clear();
      timers = [window.setTimeout(() => setFrom(here), PATIENCE), window.setTimeout(() => setFrom(null), GIVE_UP)];
    };
    document.addEventListener("click", onClick);
    // Runs when the address has changed: the page is open
    return () => {
      clear();
      document.removeEventListener("click", onClick);
    };
  }, [here]);

  return <div aria-hidden="true" className="route-thread" data-going={from === here ? "" : undefined} />;
}
