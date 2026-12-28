import { Sequins } from "@/components/three-d/sequins";
import { Film, FilmButton } from "@/components/motion/film";
import { ButtonLink } from "@/components/ui/button";
import { hero } from "@/content/home";
import { filmAt, filmStill } from "@/lib/server/film";
import type { Settings } from "@/lib/settings";
import { featuredProducts } from "./featured";
import { HeroLooks } from "./hero-looks";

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

/** The letters swing up one after the other. Read aloud, they are whole words. */
function Swing({ text, from }: { text: string; from: number }) {
  let n = from;
  return (
    <span className="swing">
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {text.split(" ").map((word, w) => (
          <span key={w}>{w > 0 && " "}<span className="swing-word">{[...word].map((letter, i) => <span key={i} style={index(n++)}>{letter}</span>)}</span></span>
        ))}
      </span>
    </span>
  );
}

/**
 * Full screen, and four layers deep: the film, sequins drifting in front of it,
 * the words, and pieces from the shop. Film and pieces answer the mouse, each at
 * its own depth. Placing is in styles/home.css, under "Hero".
 */
export async function Hero({ words }: { words: Settings["homepage"] }) {
  const { src, still, sample } = campaign(words);
  const looks = (await featuredProducts()).slice(0, 6).map(({ id, slug, name, pictures: [image] }) => ({ id, href: `/product/${slug}`, name, image }));
  return (
    <section data-hero data-tilt="scene" className="hero on-photo">
      <div data-depth="0.22" className="hero-film"><Film src={src} still={still} sizes="100vw" first /></div>
      <div className="hero-shade" aria-hidden="true" />
      <Sequins />
      <div className="wrap hero-body">
        <div data-depth="0.08" className="hero-copy">
          <p className="eyebrow hero-eyebrow settle" style={index(0)}>{words.eyebrow}</p>
          <h1 className="hero-headline">
            <Swing text={words.headline} from={1} />{" "}
            {words.headlineEnd && <em><Swing text={words.headlineEnd} from={words.headline.length} /></em>}
          </h1>
          <p className="hero-text lead settle" style={index(7)}>{words.text}</p>
          <div className="hero-actions settle" style={index(9)}>
            <ButtonLink href={hero.primary.href}>{hero.primary.label}</ButtonLink>
            <ButtonLink href={hero.secondary.href} variant="outline">{hero.secondary.label}</ButtonLink>
          </div>
        </div>
        <HeroLooks looks={looks} />
      </div>
      <div className="hero-foot wrap settle" style={index(11)}>
        <a href="#collection" className="hero-scroll eyebrow">Scroll</a>
        <span className="flex items-center gap-2">
          {sample && <span className="caption text-muted">Sample film</span>}
          <FilmButton className="-mr-3" />
        </span>
      </div>
    </section>
  );
}
