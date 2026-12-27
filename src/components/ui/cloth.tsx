import Image from "next/image";
import satin from "@/assets/photos/satin-champagne.webp";
import silk from "@/assets/photos/silk-aubergine.webp";

const cloths = { silk, satin };

/** A photograph of real cloth lying behind a band. The band needs `relative isolate`. */
export function Cloth({ kind, className = "" }: { kind: keyof typeof cloths; className?: string }) {
  return (
    <div aria-hidden="true" className={`cloth cloth-${kind} ${className}`}>
      <Image src={cloths[kind]} alt="" fill sizes="100vw" className="object-cover" />
    </div>
  );
}
