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
  const [pastHero, setPastHero] = useState(false);
  /** Light letters while the dark opening of the page is behind the header. */
  const overPhoto = darkOpenings.includes(pathname) && !pastHero;

  useEffect(() => {
    const hero = document.querySelector("[data-hero]");
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      setPastHero((hero?.getBoundingClientRect().bottom ?? Infinity) < 72);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  return (
    <header
      data-scrolled={scrolled || undefined}
      className={`group/header fixed inset-x-0 top-0 z-40 transition-colors duration-(--state) ${overPhoto ? "on-photo" : ""}`}
    >
      {/* The moving cloth passes below this. 99.5%, not solid: Chromium crops a WebGL
          canvas wrongly when a fully opaque fixed element covers part of it. */}
      <div className={`bg-page/[99.5%] absolute inset-0 border-b border-transparent transition-[background-color,border-color,opacity] duration-250 ease-out group-data-scrolled/header:border-line ${overPhoto && !scrolled ? "opacity-0" : ""}`} />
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
