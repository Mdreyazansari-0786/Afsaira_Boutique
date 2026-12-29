"use client";

import { useLinkStatus } from "next/link";

/**
 * Says that a page is on its way, inside the link that was pressed. Account
 * pages have no loading screen on purpose: it would be sent before we know who
 * is signed in, so nobody could be sent properly to the sign-in page.
 */
export function Opening({ className = "" }: { className?: string }) {
  const { pending } = useLinkStatus();
  return <span role="status" className={className}>{pending ? "Opening…" : ""}</span>;
}
