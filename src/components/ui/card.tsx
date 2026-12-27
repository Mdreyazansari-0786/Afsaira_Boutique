import Link from "next/link";
import type { Photograph } from "@/content/gallery";
import { Photo } from "./photo";

type FrameProps = {
  photo: Photograph; alt?: string; position?: string; sizes: string;
  /** The frame's shape, such as "aspect-4/5". */
  shape?: string;
  /** Swings round in 3D as it scrolls into view. */
  turn?: "left" | "right";
  /** The photograph drifts slowly inside its frame while scrolling. */
  drift?: boolean;
  /** Placed over the photograph. */
  children?: React.ReactNode;
};

/** A photograph with square corners that leans towards the mouse in 3D. */
export function PhotoFrame({ photo, alt = "", position, sizes, shape = "aspect-4/5", turn, drift, children }: FrameProps) {
  const picture = <Photo photo={photo} alt={alt} fill sizes={sizes} style={{ objectPosition: position }} className="card-photo object-cover" />;
  const frame = (
    <div data-tilt="card" className={`overflow-hidden ${shape}`}>
      {/* Taller than its frame, leaving room to drift */}
      {drift ? <div data-parallax className="absolute inset-x-0 -inset-y-[7%]">{picture}</div> : picture}
      {children}
    </div>
  );
  return turn ? <div data-turn={turn}>{frame}</div> : frame;
}

type CardProps = Omit<FrameProps, "children"> & {
  title: string; text?: string;
  /** Makes the whole card one link. */
  href?: string;
  badge?: React.ReactNode;
  className?: string;
  children?: React.ReactNode;
};

/** A photograph with a title and a line beneath it, straight on the page: no box and no shadow. */
export function PhotoCard({ title, text, href, badge, className = "", children, ...frame }: CardProps) {
  const content = (
    <>
      <PhotoFrame {...frame}>{badge && <span className="absolute bottom-0 left-0">{badge}</span>}</PhotoFrame>
      <h3 className="display-3 mt-5">{href ? <span className="stitch-link">{title}</span> : title}</h3>
      {text && <p className="text-muted mt-1.5 max-w-[34ch]">{text}</p>}
      {children}
    </>
  );
  return href ? <Link href={href} className={`card-link group block ${className}`}>{content}</Link> : <div className={className}>{content}</div>;
}

/** Words inside a stitched gold frame, for a single thing that stands apart. */
export function FramedCard({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return <div data-reveal className={`framed ${className}`}>{children}</div>;
}
