"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { IconButton } from "@/components/ui/icon-button";
import { useWishes } from "@/components/shop/bag-store";
import { currentEntry, mainNav } from "@/config/navigation";
import { ThemeChoice } from "./theme-toggle";
import { Wordmark } from "./wordmark";

/**
 * Full-screen menu for phones and tablets. Built on <dialog>, so the browser
 * handles focus trapping, the Escape key and hiding the page behind it. It
 * moves with CSS only, in globals.css under "Menu".
 */
const more = [["Wishlist", "/wishlist"], ["My Account", "/account"], ["Order Tracking", "/track-order"]] as const;

export function MobileMenu({ pathname }: { pathname: string }) {
  const current = currentEntry(pathname);
  const wishes = useWishes().length;
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (!open) {
      // Closed for good once the panel has rolled up
      const timer = window.setTimeout(() => element.close(), element.open ? 260 : 0);
      return () => window.clearTimeout(timer);
    }
    if (!element.open) element.showModal();
    document.documentElement.style.overflow = "hidden";

    // The menu is hidden on wide screens, so it must not stay open there
    const wide = window.matchMedia("(min-width: 64rem)");
    const close = () => setOpen(false);
    wide.addEventListener("change", close);
    return () => {
      wide.removeEventListener("change", close);
      document.documentElement.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="lg:hidden">
      <IconButton label="Open menu" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
        <span aria-hidden="true" className="grid w-5 gap-[7px]">
          <span className="h-[1.5px] bg-current" />
          <span className="h-[1.5px] bg-current" />
        </span>
      </IconButton>

      <dialog
        ref={dialog}
        aria-label="Menu"
        data-open={open || undefined}
        onCancel={(event) => {
          event.preventDefault();
          setOpen(false);
        }}
        // A second press of Escape closes it whatever we say
        onClose={() => setOpen(false)}
        className="menu m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent backdrop:bg-transparent"
      >
        <div className="menu-panel on-wine flex h-full flex-col overflow-y-auto">
          <div className="wrap flex h-18 shrink-0 items-center justify-between">
            <Wordmark onClick={() => setOpen(false)} />
            <IconButton label="Close menu" onClick={() => setOpen(false)} className="-mr-2.5">
              <span aria-hidden="true" className="relative block size-5">
                <span className="absolute top-1/2 h-[1.5px] w-full rotate-45 bg-current" />
                <span className="absolute top-1/2 h-[1.5px] w-full -rotate-45 bg-current" />
              </span>
            </IconButton>
          </div>
          <nav aria-label="Menu" className="wrap my-auto py-8">
            <ul>
              {mainNav.map((item, i) => (
                <li key={item.href} className="menu-item" style={{ "--i": i } as React.CSSProperties}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={current === item.href ? "true" : undefined}
                    className="aria-[current]:text-accent block py-1.5 font-serif text-[clamp(2.125rem,10vw,3.25rem)] leading-tight"
                  >
                    <span className="stitch-link" data-on={current === item.href ? "" : undefined}>{item.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="wrap pb-6">
            <ul className="border-line flex flex-wrap gap-x-7 border-t pt-4">
              {more.map(([label, href]) => (
                <li key={href}>
                  <Link href={href} onClick={() => setOpen(false)} className="group inline-flex min-h-11 items-center">
                    <span className="stitch-link">{label}{href === "/wishlist" && wishes > 0 && ` (${wishes})`}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <ThemeChoice />
          </div>
        </div>
      </dialog>
    </div>
  );
}
