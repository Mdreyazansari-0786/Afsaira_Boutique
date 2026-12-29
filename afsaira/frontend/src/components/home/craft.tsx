import { Film, FilmButton } from "@/components/motion/film";
import { Silk } from "@/components/three-d/silk";
import { TextLink } from "@/components/ui/text-link";
import { site } from "@/shared/site";
import { craft } from "@/content/home";

/**
 * The house's story on burgundy, over silk that moves in real 3D. The three
 * stages of the work stand below it as a folding screen that opens while you
 * scroll, with a film running on each panel. See styles/home.css, "Craft".
 */
export function Craft() {
  return (
    <section data-dark className="craft on-wine">
      <Silk />
      <div className="wrap craft-words">
        <h2 data-lines className="display-1 max-w-[11em]">{craft.title}</h2>
        <div data-reveal className="craft-text">
          <p className="lead max-w-[42ch]">{craft.text}</p>
          <p className="mt-4 font-serif text-2xl italic">{site.people[0].name}, <span className="text-muted">{site.people[0].role.toLowerCase()}</span></p>
          <TextLink href={craft.link.href} className="mt-2">{craft.link.label}</TextLink>
        </div>
      </div>
      <div className="wrap">
        <ol data-film-area className="screen">
          {craft.chapters.map((chapter) => (
            <li key={chapter.title} className="screen-panel">
              <Film src={{ wide: chapter.film }} still={{ wide: chapter.still, alt: chapter.alt }} sizes="(min-width: 48rem) 32vw, 92vw" />
              <div className="screen-words">
                <h3 className="display-3">{chapter.title}</h3>
                <p className="mt-2 max-w-[34ch]">{chapter.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <div className="text-muted caption flex flex-wrap items-center justify-between gap-4 pt-4 pb-6">
          <p>{craft.note}</p>
          <FilmButton className="-mr-2.5" />
        </div>
      </div>
    </section>
  );
}
