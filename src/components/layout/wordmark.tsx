import Link from "next/link";
import { site } from "@/config/site";

/** The full emblem is unreadable at header size, so the header uses the name alone. */
export function Wordmark() {
  return (
    <Link href="/" className="inline-block py-2 font-serif text-[1.625rem] leading-none tracking-[0.14em]">
      {site.name}
      <span className="sr-only">, home</span>
    </Link>
  );
}
