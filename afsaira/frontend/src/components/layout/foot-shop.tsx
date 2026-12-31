"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { NavLink } from "@/config/navigation";
import type { StackPhoto } from "@/components/three-d/photo-stack";

type Entry = NavLink & { photo: StackPhoto };

/** The shop's categories beside a photograph, which shows the one that is pointed at. */
export function FootShop({ title, links }: { title: string; links: Entry[] }) {
  const [at, setAt] = useState(0);
  /** A photograph is fetched when it is first asked for, and then stays. */
  const [met, setMet] = useState<ReadonlySet<number>>(new Set([0]));
  const show = (i: number) => {
    setAt(i);
    setMet((now) => (now.has(i) ? now : new Set(now).add(i)));
  };
  const now = links[at];
  return (
    <div className="foot-shop">
      {now && (
        <Link href={now.href} tabIndex={-1} aria-hidden="true" data-tilt="deep" className="foot-photo">
          {links.map(({ href, photo }, i) => met.has(i) && (
            <Image key={href} src={photo.image} alt="" fill sizes="13rem" data-on={i === at || undefined} style={{ objectPosition: photo.position }} />
          ))}
        </Link>
      )}
      <nav aria-label={title}>
        <h2 className="text-2xl">{title}</h2>
        <ul className="foot-links foot-links-two">
          {links.map(({ href, label }, i) => (
            <li key={href}><Link href={href} className="foot-link" onPointerEnter={() => show(i)} onFocus={() => show(i)}><span>{label}</span></Link></li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
