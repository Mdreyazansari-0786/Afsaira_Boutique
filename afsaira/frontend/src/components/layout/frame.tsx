"use client";

import { usePathname } from "next/navigation";

/** The shop's header and footer. The admin area brings its own menu instead. */
export function Frame({ header, footer, children }: Record<"header" | "footer" | "children", React.ReactNode>) {
  if (/^\/admin(\/|$)/.test(usePathname())) return children;
  return (
    <>
      {header}
      <main id="main" tabIndex={-1} className="outline-none">{children}</main>
      {footer}
    </>
  );
}
