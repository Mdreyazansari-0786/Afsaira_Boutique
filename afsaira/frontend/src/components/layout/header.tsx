"use client";

import Link, { useLinkStatus } from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { openBag, useBag, useWishes } from "@/components/shop/bag-store";
import { AccountIcon, BagIcon, HeartIcon, SearchIcon } from "@/components/ui/icons";
import { MainNav } from "./main-nav";
import { MobileMenu } from "./mobile-menu";
import { ThemeToggle } from "./theme-toggle";
import { Wordmark } from "./wordmark";

/** Pages that open dark up to the top edge. Their first section carries data-hero. */
const darkOpenings = ["/", "/about", "/gallery"];

/** Fades a little while the page behind the link is on its way. */
function Mark({ children }: { children: React.ReactNode }) {
  const { pending } = useLinkStatus();
  return <span className={`transition-opacity duration-(--state) ${pending ? "opacity-40" : ""}`}>{children}</span>;
}

function BagButton() {
  const count = useBag().reduce((sum, line) => sum + line.quantity, 0);
  return (
    <button type="button" aria-haspopup="dialog" aria-label={`Your bag, ${count === 0 ? "empty" : count === 1 ? "1 piece" : `${count} pieces`}`} onClick={openBag} className="icon-btn relative">
      <BagIcon />
      {count > 0 && <span key={count} aria-hidden="true" className="bag-count">{count}</span>}
    </button>
  );
}

function WishlistLink() {
  const count = useWishes().length;
  return (
    <Link href="/wishlist" aria-label={count ? `Wishlist, ${count === 1 ? "1 piece" : `${count} pieces`}` : "Wishlist"} className="icon-btn relative max-[26rem]:hidden">
      <Mark><HeartIcon /></Mark>
      {count > 0 && <span key={count} aria-hidden="true" className="bag-count">{count}</span>}
    </Link>
  );
}

export function Header() {
  const pathname = usePathname();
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

  return (
    <header
      data-scrolled={scrolled || undefined}
      className={`group/header fixed inset-x-0 top-0 z-40 transition-colors duration-(--state) ${overDark ? "on-photo" : ""}`}
    >
      {/* A layer of its own: Chrome otherwise paints part of it too tall, beside the turning emblem */}
      <div className={`bg-page absolute inset-0 will-change-[opacity] border-b border-transparent transition-[background-color,border-color,opacity] duration-250 ease-out group-data-scrolled/header:border-line ${opening && !scrolled ? "opacity-0" : ""}`} />
      <div className="wrap relative flex h-18 items-center justify-between gap-2 sm:gap-6">
        <Wordmark />

        <MainNav pathname={pathname} />

        <div className="-mr-2.5 flex items-center">
          <Link href="/shop#search" aria-label="Search the shop" className="icon-btn max-[22.5rem]:hidden"><Mark><SearchIcon /></Mark></Link>
          <WishlistLink />
          <Link href="/account" aria-label="My account" className="icon-btn max-sm:hidden"><Mark><AccountIcon /></Mark></Link>
          {/* Elsewhere the choice is in the menu and the footer */}
          <span className="hidden xl:block"><ThemeToggle /></span>
          <BagButton />
          <MobileMenu pathname={pathname} />
        </div>
      </div>
    </header>
  );
}
