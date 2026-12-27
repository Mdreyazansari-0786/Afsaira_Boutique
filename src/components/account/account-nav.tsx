"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { clearDraft } from "@/components/stitching/draft-store";
import { Opening } from "./opening";
import { send } from "./send";

const pages = [
  { label: "Enquiries and orders", href: "/account" },
  { label: "Appointments", href: "/account/appointments" },
  { label: "Measurements", href: "/account/measurements" },
  { label: "Your details", href: "/account/details" },
];

export function AccountNav({ staff }: { staff: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const [state, setState] = useState<"" | "busy" | "failed">("");
  const isCurrent = (href: string) => pathname === href || (href === "/account" && pathname.startsWith("/account/enquiries"));

  const signOut = async () => {
    setState("busy");
    const result = await send("/api/session", "DELETE");
    if (!result.ok) return setState("failed");
    clearDraft();
    router.replace("/");
    router.refresh();
  };

  return (
    <nav aria-label="Account" className="border-line border-b border-dashed">
      <ul className="flex flex-wrap gap-x-8">
        {pages.map(({ label, href }) => (
          <li key={href}>
            <Link href={href} aria-current={isCurrent(href) ? "page" : undefined} className="group flex min-h-12 items-center">
              <span className="stitch-link" data-on={isCurrent(href) ? "" : undefined}>{label}</span>
              <Opening className="text-muted ml-2 caption empty:hidden" />
            </Link>
          </li>
        ))}
        {staff && (
          <li>
            <Link href="/admin" className="group flex min-h-12 items-center"><span className="stitch-link">Admin</span></Link>
          </li>
        )}
        <li className="sm:ml-auto">
          <button type="button" onClick={signOut} disabled={state === "busy"} className="group text-muted min-h-12 cursor-pointer">
            <span className="stitch-link">Sign out</span>
          </button>
        </li>
      </ul>
      <p role="alert" className="text-problem pb-3 empty:hidden">{state === "failed" ? "You are still signed in. Please try again." : ""}</p>
    </nav>
  );
}
