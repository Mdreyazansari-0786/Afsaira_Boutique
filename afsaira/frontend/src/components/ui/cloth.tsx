import Image from "next/image";
import silk from "@/assets/photos/silk-aubergine.webp";

/** A photograph of real cloth lying behind a band. The band needs `relative isolate`. */
export function Cloth({ kind, className = "" }: { kind: "silk" | "satin"; className?: string }) {
  return (
    <div aria-hidden="true" className={`cloth cloth-${kind} ${className}`}>
      {kind === "silk" && <Image src={silk} alt="" fill sizes="100vw" className="object-cover" />}
    </div>
  );
}
