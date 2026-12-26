import { ButtonLink } from "@/components/ui/button-link";
import { stitchingCta } from "@/content/pages";

/** Closing invitation on inner pages. */
export function StitchingCta() {
  return (
    <section className="on-burgundy">
      <div className="wrap flex flex-wrap items-end justify-between gap-x-12 gap-y-8 py-20 lg:py-28">
        <div>
          <h2 data-lines className="display-2">{stitchingCta.title}</h2>
          <p className="text-muted mt-4 lg:text-lg">{stitchingCta.text}</p>
        </div>
        <ButtonLink href={stitchingCta.link.href}>{stitchingCta.link.label}</ButtonLink>
      </div>
    </section>
  );
}
