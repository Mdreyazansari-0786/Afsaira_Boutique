"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Opening } from "@/components/account/opening";
import { send } from "@/components/account/send";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { Emblem } from "@/components/three-d/emblem";
import { Cloth } from "@/components/ui/cloth";
import { NavIcon } from "./nav-icon";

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
      <nav aria-label="Admin" className="grid gap-5 lg:gap-3.5">
        {groups.map((group) => (
          <div key={group.title}>
            <p className="admin-group">{group.title}</p>
            <ul>
              {group.links.map(({ label, href }) => (
                <li key={href}>
                  <Link href={href} aria-current={isCurrent(href) ? "page" : undefined} className="admin-link">
                    <NavIcon href={href} />
                    <span>{label}</span>
                    {href === "/admin/notifications" && alerts > 0 && <span className="nav-count">{alerts > 99 ? "99+" : alerts}<span className="sr-only"> new</span></span>}
                    <Opening className="text-muted ml-2 caption empty:hidden" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="border-line mt-6 border-t pt-5 lg:mt-4 lg:pt-4">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="admin-initial font-serif">{name.trim().charAt(0).toUpperCase()}</span>
          <div className="min-w-0"><p className="truncate">{name}</p><p className="text-muted caption">{role}</p></div>
        </div>
        <div className="mt-1 flex flex-wrap gap-x-6">
          <Link href="/" className="group flex min-h-11 items-center"><span className="stitch-link">Website</span></Link>
          <button type="button" onClick={signOut} className="group min-h-11 cursor-pointer"><span className="stitch-link">Sign out</span></button>
        </div>
        <p role="alert" className="empty:hidden">{problem}</p>
      </div>
    </>
  );

  return (
    <header className="admin-side on-wine relative isolate lg:sticky lg:top-0 lg:h-dvh">
      <Cloth kind="silk" />
      <div className="flex h-18 items-center justify-between px-5 lg:h-auto lg:px-6 lg:pt-5 lg:pb-3">
        <Link href="/admin" data-emblem aria-label="AFSAIRA admin, overview" className="flex items-center gap-3 font-serif text-xl tracking-[0.12em]">
          <span className="w-14"><Emblem width={92} eager /></span>
          <span>AFSAIRA</span>
        </Link>
        <ThemeToggle />
      </div>
      <details ref={menu} className="group/menu px-5 pb-1 lg:hidden">
        <summary className="min-h-12 cursor-pointer py-3 font-medium">Menu</summary>
        <div className="pt-2 pb-7">{links}</div>
      </details>
      <div className="admin-scroll max-lg:hidden">{links}</div>
    </header>
  );
}
