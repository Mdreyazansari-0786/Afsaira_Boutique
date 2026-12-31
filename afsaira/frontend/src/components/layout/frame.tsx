"use client";

import { usePathname } from "next/navigation";
import { Cloth } from "@/components/ui/cloth";

/** The shop's header and footer. The admin area brings its own menu instead. */
export function Frame({ header, footer, children }: Record<"header" | "footer" | "children", React.ReactNode>) {
  const pathname = usePathname();
  if (/^\/admin(\/|$)/.test(pathname)) return children;
  return (
    <>
      {header}
      <main id="main" tabIndex={-1} className="relative isolate outline-none">
        {/* Satin in the colour of the page behind its first words. The homepage opens with its film instead. */}
        {pathname !== "/" && <Cloth kind="satin" />}
        {children}
      </main>
      {footer}
    </>
  );
}
