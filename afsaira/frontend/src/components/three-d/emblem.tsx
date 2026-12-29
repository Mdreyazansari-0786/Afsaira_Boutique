import Image from "next/image";
import edge from "@/assets/emblem/edge.webp";
import frontLarge from "@/assets/emblem/front-large.webp";
import front from "@/assets/emblem/front.webp";
import relief from "@/assets/emblem/relief.webp";

type Props = {
  /** Displayed width in pixels, used to pick a sharp enough picture. */
  width: number;
  /** Only when the width differs between screens. */
  sizes?: string;
  alt?: string;
  className?: string;
  /** Load at once: for the header. */
  eager?: boolean;
};

const SLICES = 9;

/**
 * The AFSAIRA emblem as a solid pendant. Thin gold slices are stacked behind the
 * artwork to give it real thickness, and the lettering stands proud of the front.
 * All movement is CSS, in globals.css under "Emblem", so it costs no JavaScript.
 */
export function Emblem({ width, sizes = `${width}px`, alt = "", className = "", eager }: Props) {
  const picture = width > 180 ? frontLarge : front;
  const loading = eager ? "eager" : "lazy";
  const slice = { backgroundImage: `url(${edge.src})` };

  return (
    <span className={`emblem ${className}`}>
      <span className="emblem-tilt">
        <span className="emblem-turn">
          {Array.from({ length: SLICES }, (_, i) => (
            <span key={i} className="emblem-slice" style={{ ...slice, "--z": i / (SLICES - 1) - 0.5 } as React.CSSProperties} />
          ))}
          <Image src={picture} alt="" sizes={sizes} loading={loading} className="emblem-back" />
          <Image src={picture} alt={alt} sizes={sizes} loading={loading} className="emblem-front" />
          <Image src={relief} alt="" sizes={sizes} loading={loading} className="emblem-relief" />
          <span className="emblem-gleam" style={{ maskImage: `url(${edge.src})` }} />
        </span>
      </span>
    </span>
  );
}
