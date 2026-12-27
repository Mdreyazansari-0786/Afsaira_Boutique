"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { AccountIcon } from "@/components/ui/icons";
import { mainNav } from "@/config/navigation";
import { MobileMenu } from "./mobile-menu";
import { ThemeToggle } from "./theme-toggle";
import { Wordmark } from "./wordmark";

export function Header() {
  const pathname = usePathname();
  const isCurrent = (href: string) =>
    pathname === href || (href === "/#collections" && pathname.startsWith("/collections/"));
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      data-scrolled={scrolled || undefined}
      className="group/header fixed inset-x-0 top-0 z-40"
    >
      {/* The hero silk hangs from below this. 99.5%, not solid: Chromium crops a WebGL
          canvas wrongly when a fully opaque fixed element covers part of it. */}
      <div className="bg-page/[99.5%] absolute inset-0 border-b border-transparent transition-colors duration-250 ease-out group-data-scrolled/header:border-line" />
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
          <Link href="/account" aria-label="Your account" className="icon-btn">
            <AccountIcon />
          </Link>
          <ThemeToggle />
          <MobileMenu isCurrent={isCurrent} />
        </div>
      </div>
    </header>
  );
}
