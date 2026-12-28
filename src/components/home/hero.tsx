import { Film, FilmButton } from "@/components/motion/film";
import { ButtonLink } from "@/components/ui/button";
import { hero } from "@/content/home";
import { filmAt, filmStill } from "@/lib/server/film";
import type { Settings } from "@/lib/settings";

const index = (i: number) => ({ "--i": i }) as React.CSSProperties;
/** Cloudinary's picture of an uploaded film: only its shape matters here, it is cut to fit the screen. */
const still = (src: string, tall = false) => (tall ? { src, width: 1000, height: 1778 } : { src, width: 2000, height: 1125 });

/** The film that opens the website: AFSAIRA's own once it is uploaded, a marked sample until then. */
function campaign({ film, filmTall, poster: uploaded }: Settings["homepage"]) {
  const poster = uploaded && { src: uploaded.url, width: uploaded.width, height: uploaded.height };
  if (!film) return { src: hero.film, still: poster ? { wide: poster, tall: undefined, alt: hero.still.alt } : hero.still, sample: true };
  return {
    src: { wide: filmAt(film.url), tall: filmAt((filmTall ?? film).url, true) },
    still: { wide: poster ?? still(filmStill(film.url)), tall: filmTall ? still(filmStill(filmTall.url, true), true) : undefined, alt: "" },
    sample: false,
  };
}

/** Full screen, dark, and quiet enough for the words to be read. Placing is in styles/home.css, under "Hero". */
export function Hero({ words }: { words: Settings["homepage"] }) {
  const { src, still, sample } = campaign(words);
  return (
    <section data-hero className="hero on-photo">
      <div data-depth="0.22" className="hero-film"><Film src={src} still={still} sizes="100vw" first /></div>
      <div className="hero-shade" aria-hidden="true" />
      <div data-depth="0.08" className="hero-copy wrap">
        <p className="eyebrow hero-eyebrow settle" style={index(0)}>{words.eyebrow}</p>
        <h1 className="hero-headline">
          <span className="rise" style={index(1)}><span>{words.headline}</span></span>{" "}
          {words.headlineEnd && <span className="rise" style={index(3)}><span><em>{words.headlineEnd}</em></span></span>}
        </h1>
        <p className="hero-text lead settle" style={index(5)}>{words.text}</p>
        <div className="hero-actions settle" style={index(7)}>
          <ButtonLink href={hero.primary.href}>{hero.primary.label}</ButtonLink>
          <ButtonLink href={hero.secondary.href} variant="outline">{hero.secondary.label}</ButtonLink>
        </div>
      </div>
      <div className="hero-foot wrap settle" style={index(9)}>
        <a href="#collection" className="hero-scroll eyebrow">Scroll</a>
        <span className="flex items-center gap-2">
          {sample && <span className="caption text-muted">Sample film</span>}
          <FilmButton className="-mr-3" />
        </span>
      </div>
    </section>
  );
}
