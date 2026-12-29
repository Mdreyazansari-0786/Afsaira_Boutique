"use client";
import Link from "next/link";
import { Photo } from "@/components/ui/photo";
import { formatRupees } from "@/shared/format";
import type { Priced } from "@/shared/shop/bag";
import { MOST_OF_ONE } from "@/shared/shop/product";
import { removeLine, setQuantity } from "./bag-store";
import { Stepper } from "./stepper";

const troubles = { gone: "No longer in the shop", "sold-out": "Sold out in this size", "fewer-left": "" } as const;

/** What is in the bag, with today's price of each piece. */
export function BagLines({ lines, onLeave }: { lines: Priced[]; onLeave?: () => void }) {
  return (
    <ul className="bag-lines">
      {lines.map((line) => {
        const { item } = line;
        const colour = item?.colours.find((c) => c.id === line.colour);
        const picture = item && (item.pictures.find((p) => p.colour && p.colour === line.colour) ?? item.pictures[0]);
        const name = item?.name ?? "A piece that has gone";
        return (
          <li key={`${line.product}${line.size}${line.colour}`} className="bag-line">
            <div className="bg-studio relative aspect-3/4 overflow-hidden">{picture && <Photo photo={picture} alt="" fill sizes="112px" className="object-cover" />}</div>
            <div className="min-w-0">
              <p className="font-serif text-xl leading-tight">{item ? <Link href={`/product/${item.slug}`} onClick={onLeave} className="group"><span className="stitch-link">{name}</span></Link> : name}</p>
              <p className="text-muted caption mt-1">{[line.size, colour?.name].filter(Boolean).join(", ")}</p>
              {line.trouble && <p className="text-problem caption mt-1 font-medium">{line.trouble === "fewer-left" ? `Only ${line.left} left` : troubles[line.trouble]}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1">
                {(!line.trouble || line.trouble === "fewer-left") && <Stepper value={line.quantity} most={Math.min(MOST_OF_ONE, line.left)} label={`How many: ${name}`} onChange={(n) => setQuantity(line, Math.min(n, line.left))} />}
                <button type="button" onClick={() => removeLine(line)} className="group caption min-h-11 cursor-pointer"><span className="stitch-link" data-on="">Remove<span className="sr-only"> {name}, {line.size}</span></span></button>
              </div>
            </div>
            <p className="text-right tabular-nums">{line.amount > 0 && line.trouble !== "sold-out" && formatRupees(line.amount)}</p>
          </li>
        );
      })}
    </ul>
  );
}
