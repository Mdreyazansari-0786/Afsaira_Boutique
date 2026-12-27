import { Film, FilmButton } from "@/components/motion/film";
import { ButtonLink } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";
import { site } from "@/config/site";
import { hero } from "@/content/home";

const index = (i: number) => ({ "--i": i }) as React.CSSProperties;

/**
 * The film fills the screen; on wide screens it shows three stages of the work
 * side by side. The name runs across it from edge to edge. Placing is in
 * globals.css, under "Hero".
 */
export function Hero() {
  return (
    <section data-hero className="hero on-photo">
      <div data-depth="0.12" className="hero-film">
        <Film src={hero.film} still={hero.still} sizes="100vw" first />
      </div>
      <div className="hero-shade" aria-hidden="true" />
      <div className="hero-copy wrap">
        <h1>
          <span className="hero-name">
            <span className="sr-only">{site.name} </span>
            {[...site.name].map((letter, i) => (
              <span key={i} aria-hidden="true" className="rise" style={index(i)}><span>{letter}</span></span>
            ))}
          </span>
          <span className="hero-headline settle" style={index(0)}>{hero.headline[0]} <em>{hero.headline[1]}</em></span>
        </h1>
        <p className="hero-text settle" style={index(1)}>{hero.text}</p>
        <div className="hero-actions settle" style={index(2)}>
          <ButtonLink href={hero.primary.href}>{hero.primary.label}</ButtonLink>
          <TextLink href={hero.secondary.href}>{hero.secondary.label}</TextLink>
        </div>
      </div>
      <div className="hero-foot settle" style={index(4)}>
        <a href="#collection" className="hero-scroll caption">Scroll</a>
        <FilmButton className="hero-pause" />
      </div>
    </section>
  );
}
