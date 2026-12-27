"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AccountIcon } from "@/components/ui/icons";
import { mainNav } from "@/config/navigation";
import { MobileMenu } from "./mobile-menu";
import { ThemeToggle } from "./theme-toggle";
import { Wordmark } from "./wordmark";

/** Pages that open dark up to the top edge. Their first section carries data-hero. */
const darkOpenings = ["/", "/about"];

/** Fades a little while the page behind the link is on its way. */
function AccountMark() {
  const { pending } = useLinkStatus();
  return <span className={`transition-opacity duration-(--state) ${pending ? "opacity-40" : ""}`}><AccountIcon /></span>;
}

export function Header() {
  const pathname = usePathname();
  const isCurrent = (href: string) =>
    pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
  const [scrolled, setScrolled] = useState(false);
  /** What lies behind the header. Unknown until the page has loaded. */
  const [behind, setBehind] = useState<{ page: string; opening: boolean; dark: boolean } | null>(null);
  const known = behind?.page === pathname ? behind : null;
  const opening = known ? known.opening : darkOpenings.includes(pathname);
  /** The header turns dark with light letters over the page's dark sections. */
  const overDark = known ? known.dark : opening;

  useEffect(() => {
    const sections = [...document.querySelectorAll<HTMLElement>("[data-hero], [data-dark]")];
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      const section = sections.find((element) => {
        const { top, bottom } = element.getBoundingClientRect();
        return top < 48 && bottom > 48;
      });
      const next = { page: pathname, opening: section?.dataset.hero !== undefined, dark: Boolean(section) };
      setBehind((last) => (last && last.page === next.page && last.opening === next.opening && last.dark === next.dark ? last : next));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  // On the homepage the film carries the name, so the emblem stands alone until it has passed.
  return (
    <header
      data-scrolled={scrolled || undefined}
      data-nameless={(opening && pathname === "/") || undefined}
      className={`group/header fixed inset-x-0 top-0 z-40 transition-colors duration-(--state) ${overDark ? "on-photo" : ""}`}
    >
      {/* The moving cloth passes below this. 99.5%, not solid: Chromium crops a WebGL
          canvas wrongly when a fully opaque fixed element covers part of it. */}
      <div className={`bg-page/[99.5%] absolute inset-0 border-b border-transparent transition-[background-color,border-color,opacity] duration-250 ease-out group-data-scrolled/header:border-line ${opening && !scrolled ? "opacity-0" : ""}`} />
      <div className="wrap relative flex h-18 items-center justify-between gap-2 sm:gap-6">
        <Wordmark />

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-5 whitespace-nowrap xl:gap-9">
            {mainNav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={pathname === item.href ? "page" : isCurrent(item.href) ? "true" : undefined}
                  className="group flex min-h-11 items-center caption"
                >
                  <span className="stitch-link" data-on={isCurrent(item.href) ? "" : undefined}>
                    {item.label}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="-mr-2.5 flex items-center">
          <Link href="/account" aria-label="My account" className="icon-btn">
            <AccountMark />
          </Link>
          {/* On the narrowest phones the choice is in the footer only */}
          <span className="hidden min-[22.5rem]:block"><ThemeToggle /></span>
          <MobileMenu isCurrent={isCurrent} />
        </div>
      </div>
    </header>
  );
}
