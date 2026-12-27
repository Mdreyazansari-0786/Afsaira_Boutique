import Link from "next/link";
import { Emblem } from "@/components/three-d/emblem";
import { site } from "@/config/site";

/** The 3D emblem with the name beside it, so the name stays readable at header size. */
export function Wordmark({ onClick }: { onClick?: () => void }) {
  return (
    <Link href="/" onClick={onClick} data-emblem className="flex h-18 items-center gap-2.5 font-serif text-xl leading-none tracking-[0.12em] sm:gap-3.5 sm:text-[1.625rem] sm:tracking-[0.14em]">
      <span className="header-emblem mt-1.5 shrink-0 self-start">
        <Emblem width={92} eager />
      </span>
      <span className="header-name">{site.name}</span>
      <span className="sr-only">, home</span>
    </Link>
  );
}
