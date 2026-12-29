"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { currentEntry, mainNav } from "@/config/navigation";

/** The menu on wide screens. One thread marks the page you are on, and slides to whatever you point at. */
export function MainNav({ pathname }: { pathname: string }) {
  const list = useRef<HTMLUListElement>(null);
  const current = currentEntry(pathname);

  useEffect(() => {
    const element = list.current;
    if (!element) return;
    const mark = (link: Element | null | undefined) => {
      const text = link?.firstElementChild;
      if (!text) return element.style.setProperty("--on", "0");
      const outer = element.getBoundingClientRect();
      const { left, width } = text.getBoundingClientRect();
      element.style.setProperty("--x", `${left - outer.left}px`);
      element.style.setProperty("--w", `${width}`);
      element.style.setProperty("--on", "1");
    };
    const home = () => mark(element.querySelector("[aria-current]"));
    const onOver = (event: Event) => event.target instanceof Element && mark(event.target.closest("a") ?? element.querySelector("[aria-current]"));
    home();
    const observer = new ResizeObserver(home);
    observer.observe(element);
    const mouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (mouse) element.addEventListener("pointerover", onOver);
    element.addEventListener("pointerleave", home);
    return () => {
      observer.disconnect();
      element.removeEventListener("pointerover", onOver);
      element.removeEventListener("pointerleave", home);
    };
  }, [current]);

  return (
    <nav aria-label="Main" className="hidden lg:block">
      <ul ref={list} className="main-nav">
        {mainNav.map(({ href, label }) => (
          <li key={href}>
            <Link href={href} aria-current={pathname === href ? "page" : current === href ? "true" : undefined}><span>{label}</span></Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
