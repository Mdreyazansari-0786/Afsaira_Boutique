type SectionProps = {
  id?: string;
  /** "page" follows the theme, silk is a shade warmer, aubergine is the deep one. */
  tone?: "page" | "silk" | "aubergine";
  /** "section" for a chapter of the page, "band" for a short one. */
  space?: "section" | "band";
  /** A stitched line above. */
  seam?: boolean;
  /** Classes for the content, such as a grid. */
  className?: string;
  children: React.ReactNode;
};

const tones = { page: "", silk: "on-silk", aubergine: "on-aubergine" };

/** Every chapter of a page: the same edges and the same air above and below. */
export function Section({ id, tone = "page", space = "section", seam, className = "", children }: SectionProps) {
  return (
    <section id={id} className={`overflow-x-clip ${tones[tone]} ${seam ? "border-line border-t" : ""}`}>
      <div className={`wrap ${space === "band" ? "py-band" : "py-section"} ${className}`}>{children}</div>
    </section>
  );
}

type HeadingProps = {
  title: string;
  /** "lines" rises line by line, "words" inks in word by word while scrolling. */
  effect?: "lines" | "words";
  size?: "large" | "small";
  className?: string;
  /** Stands to the right of the heading, or below it on phones. */
  children?: React.ReactNode;
};

export function SectionHeading({ title, effect = "lines", size = "large", className = "", children }: HeadingProps) {
  const heading = (
    <h2 {...{ [`data-${effect}`]: "" }} className={`${size === "large" ? "display-2" : "display-3"} ${children ? "" : className}`}>{title}</h2>
  );
  if (!children) return heading;
  return <div className={`flex flex-wrap items-end justify-between gap-x-column gap-y-5 ${className}`}>{heading}{children}</div>;
}

/** The title at the top of an inner page, with the sentence that introduces it. */
export function PageHeading({ title, lead, className = "" }: { title: string; lead: string; className?: string }) {
  return (
    <div className={className}>
      <h1 className="display-1">{title}</h1>
      <p className="lead mt-6 max-w-[48ch]">{lead}</p>
    </div>
  );
}
