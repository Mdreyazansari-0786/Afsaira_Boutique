import { ButtonLink } from "@/components/ui/button";
import { Cloth } from "@/components/ui/cloth";
import { TextLink } from "@/components/ui/text-link";
import { bespoke } from "@/content/home";
import { Journey } from "./journey";

/** The appointment: four steps on champagne satin, and three ways to begin. */
export function Bespoke() {
  return (
    <section className="on-blush relative isolate">
      <Cloth kind="satin" />
      <div className="wrap py-section">
        <div className="spread items-end">
          <h2 data-lines className="display-1 col-span-full max-w-[9em] lg:col-span-8">{bespoke.title}</h2>
          <p data-reveal className="lead col-span-full max-w-[36ch] lg:col-span-4">{bespoke.text}</p>
        </div>
        <Journey steps={bespoke.steps} />
        <div data-reveal className="mt-head flex flex-wrap items-center gap-x-9 gap-y-4 lg:ml-[50%] lg:pl-4">
          <ButtonLink href={bespoke.primary.href}>{bespoke.primary.label}</ButtonLink>
          <TextLink href={bespoke.secondary.href}>{bespoke.secondary.label}</TextLink>
        </div>
        <h3 className="display-3 mt-section">{bespoke.startTitle}</h3>
        <ul className="mt-8 grid gap-x-column gap-y-9 sm:grid-cols-3">
          {bespoke.starts.map((start) => (
            <li key={start.title} data-reveal className="border-gold border-t pt-5">
              <h4 className="font-serif text-2xl">{start.title}</h4>
              <p className="text-muted mt-2 max-w-[36ch]">{start.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
