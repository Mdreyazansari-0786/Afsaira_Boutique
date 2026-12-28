import { Film, FilmButton } from "@/components/motion/film";
import { Silk } from "@/components/three-d/silk";
import { TextLink } from "@/components/ui/text-link";
import { site } from "@/config/site";
import { craft } from "@/content/home";
import { CraftThread } from "./craft-thread";

/**
 * The house's story on burgundy. It opens on a length of silk that moves in real
 * 3D; then three stages of the work, each a window onto a film that stands still
 * behind the page. The windows are plain CSS, in styles/home.css under "Craft".
 */
export function Craft() {
  return (
    <section data-dark className="on-wine relative">
      <div className="silk-band">
        <Silk />
        <div className="wrap silk-words">
          <h2 data-lines className="display-1 max-w-[11em]">{craft.title}</h2>
          <div data-reveal className="mt-10 lg:ml-[50%]">
            <p className="lead max-w-[42ch]">{craft.text}</p>
            <p className="mt-6 font-serif text-2xl italic">{site.people[0].name}, <span className="text-muted">{site.people[0].role.toLowerCase()}</span></p>
            <TextLink href={craft.link.href} className="mt-3">{craft.link.label}</TextLink>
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
