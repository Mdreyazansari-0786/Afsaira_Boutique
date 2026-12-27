import { Film, FilmButton } from "@/components/motion/film";
import { Cloth } from "@/components/ui/cloth";
import { site } from "@/config/site";
import { craft } from "@/content/home";
import { CraftThread } from "./craft-thread";

/**
 * Five stages, each a window onto a film that stands still behind the page: as
 * you scroll, the next stage is uncovered over the last. Plain CSS, in
 * globals.css under "Craft", so it works without JavaScript too.
 */
export function Craft() {
  return (
    <section data-dark className="on-aubergine relative">
      <div className="relative isolate overflow-hidden">
        <Cloth kind="silk" />
        <div className="wrap spread items-end py-section">
          <h2 data-lines className="display-1 col-span-full lg:col-span-10">{craft.title}</h2>
          <div data-reveal className="col-span-full lg:col-span-5 lg:col-start-8">
            <p className="lead text-muted max-w-[46ch]">{craft.text}</p>
            <p className="mt-8 font-serif text-2xl italic">
              {site.people[0].name}, <span className="text-muted">{site.people[0].role.toLowerCase()}</span>
            </p>
          </div>
        </div>
      </div>
      <div className="relative">
        <CraftThread />
        <ol className="chapters">
          {craft.chapters.map((chapter) => (
            <li key={chapter.title} data-film-area className="chapter">
              <div className="chapter-film">
                <Film src={{ wide: chapter.film }} still={{ wide: chapter.still, alt: chapter.alt }} sizes="(orientation: landscape) 56vw, 100vw" />
              </div>
              <div className="chapter-copy">
                <h3 data-lines className="display-2">{chapter.title}</h3>
                <p data-reveal className="lead text-muted mt-5 max-w-[34ch]">{chapter.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
      <div className="wrap text-muted caption flex flex-wrap items-center justify-between gap-4 py-6">
        <p>{craft.note}</p>
        <FilmButton className="-mr-2.5" />
      </div>
    </section>
  );
}
