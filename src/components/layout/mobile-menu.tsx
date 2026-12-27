"use client";

import { AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { IconButton } from "@/components/ui/icon-button";
import { mainNav } from "@/config/navigation";
import { ThemeChoice } from "./theme-toggle";
import { Wordmark } from "./wordmark";

const easeOut = [0.23, 1, 0.32, 1] as const;

/**
 * Full-screen menu for phones and tablets. Built on <dialog>, so the browser
 * handles focus trapping, the Escape key and hiding the page behind it.
 */
export function MobileMenu({ isCurrent }: { isCurrent: (href: string) => boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    dialog.current?.showModal();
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
        onCancel={(event) => {
          event.preventDefault();
          setOpen(false);
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent backdrop:bg-transparent"
      >
        <LazyMotion features={domAnimation} strict>
          <AnimatePresence onExitComplete={() => dialog.current?.close()}>
            {open && (
              <m.div
                key="menu"
                className="on-burgundy flex h-full flex-col overflow-y-auto"
                initial={reduced ? { opacity: 0 } : { clipPath: "inset(0% 0% 100% 0%)" }}
                animate={reduced ? { opacity: 1 } : { clipPath: "inset(0% 0% 0% 0%)" }}
                exit={
                  reduced
                    ? { opacity: 0, transition: { duration: 0.15 } }
                    : { clipPath: "inset(0% 0% 100% 0%)", transition: { duration: 0.26, ease: easeOut } }
                }
                transition={{ duration: reduced ? 0.2 : 0.45, ease: easeOut }}
              >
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
                      <m.li
                        key={item.href}
                        initial={reduced ? false : { opacity: 0, transform: "translateY(18px)" }}
                        animate={{ opacity: 1, transform: "translateY(0px)" }}
                        transition={{ duration: 0.45, ease: easeOut, delay: 0.1 + i * 0.045 }}
                      >
                        <Link
                          href={item.href}
                          onClick={() => setOpen(false)}
                          aria-current={isCurrent(item.href) ? "true" : undefined}
                          className="aria-[current]:text-accent block py-2 font-serif text-[clamp(2rem,9vw,3rem)] leading-tight"
                        >
                          <span className="stitch-link" data-on={isCurrent(item.href) ? "" : undefined}>{item.label}</span>
                        </Link>
                      </m.li>
                    ))}
                  </ul>
                </nav>
                <div className="wrap pb-6">
                  <ul className="border-line flex flex-wrap gap-x-7 border-t border-dashed pt-4">
                    {[["Your Account", "/account"], ["Track an Order", "/track-order"]].map(([label, href]) => (
                      <li key={href}>
                        <Link href={href as string} onClick={() => setOpen(false)} className="group inline-flex min-h-11 items-center">
                          <span className="stitch-link">{label}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <ThemeChoice />
                </div>
              </m.div>
            )}
          </AnimatePresence>
        </LazyMotion>
      </dialog>
    </div>
  );
}
