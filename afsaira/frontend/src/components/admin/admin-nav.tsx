"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Opening } from "@/components/account/opening";
import { send } from "@/components/account/send";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Emblem } from "@/components/three-d/emblem";

type Groups = { title: string; links: { label: string; href: string }[] }[];

export function AdminNav({ groups, name, role, alerts }: { alerts: number; groups: Groups; name: string; role: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const menu = useRef<HTMLDetailsElement>(null);
  const [problem, setProblem] = useState("");
  const isCurrent = (href: string) => pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`));

  // On a phone the menu closes once a page has been chosen
  useEffect(() => menu.current?.removeAttribute("open"), [pathname]);

  const signOut = async () => {
    const result = await send("/auth/logout", "POST", {});
    if (!result.ok) return setProblem("You are still signed in. Please try again.");
    router.replace("/admin/login");
    router.refresh();
  };

  const links = (
    <>
      <nav aria-label="Admin" className="grid gap-6 lg:gap-4">
        {groups.map((group) => (
          <div key={group.title}>
            <p className="text-muted caption">{group.title}</p>
            <ul>
              {group.links.map(({ label, href }) => (
                <li key={href}>
                  <Link href={href} aria-current={isCurrent(href) ? "page" : undefined} className="group flex min-h-11 items-center lg:min-h-8">
                    <span className="stitch-link" data-on={isCurrent(href) ? "" : undefined}>{label}</span>
                    {href === "/admin/notifications" && alerts > 0 && <span className="nav-count">{alerts > 99 ? "99+" : alerts}<span className="sr-only"> new</span></span>}
                    <Opening className="text-muted ml-2 caption empty:hidden" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-line mt-8 border-t pt-5 lg:mt-5 lg:pt-4">
        <p className="break-words">{name}</p>
        <p className="text-muted caption">{role}</p>
        <div className="mt-1 flex flex-wrap gap-x-6">
          <Link href="/" className="group flex min-h-11 items-center"><span className="stitch-link">Website</span></Link>
          <button type="button" onClick={signOut} className="group min-h-11 cursor-pointer"><span className="stitch-link">Sign out</span></button>
        </div>
        <p role="alert" className="empty:hidden">{problem}</p>
      </div>
    </>
  );

  return (
    <header className="on-wine border-line lg:sticky lg:border-r lg:top-0 lg:h-dvh lg:overflow-y-auto">
      <div className="flex h-18 items-center justify-between px-5 lg:h-auto lg:px-7 lg:pt-5">
        <Link href="/admin" data-emblem aria-label="AFSAIRA admin, overview" className="flex items-center gap-3 font-serif text-xl tracking-[0.12em]">
          <span className="w-14 lg:w-22"><Emblem width={92} eager /></span>
          <span className="lg:hidden">AFSAIRA</span>
        </Link>
        <ThemeToggle />
      </div>
      <details ref={menu} className="group/menu px-5 pb-1 lg:hidden">
        <summary className="min-h-12 cursor-pointer py-3 font-medium">Menu</summary>
        <div className="pt-2 pb-7">{links}</div>
      </details>
      <div className="hidden px-7 pt-4 pb-4 lg:block">{links}</div>
    </header>
  );
}
