import { ButtonLink } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";
import { hero } from "@/content/home";
import { HeroPhoto } from "./hero-photo";

const index = (i: number) => ({ "--i": i }) as React.CSSProperties;

/**
 * One photograph across the whole width. Its cloth ends in a cut-out hem, which
 * hangs over the next section. Placing is in globals.css, under "Hero".
 */
export function Hero() {
  return (
    <section data-hero className="hero">
      <div className="hero-scene">
        <div data-depth="0.05" className="hero-picture">
          <HeroPhoto image={hero.photo.image} alt={hero.photo.alt} cloth={hero.photo.cloth} sizes="(orientation: landscape) 100vw, 120vw" />
        </div>
      </div>
      <div className="hero-copy wrap">
        <div className="hero-words on-photo">
          <h1 data-depth="-0.12" className="hero-title">
            {hero.lines.map((line, i) => (
              <span key={line} className="rise" style={index(i)}>
                <span>{line} </span>
              </span>
            ))}
          </h1>
          <p className="settle lead max-w-[min(34ch,34cqw)] portrait:max-w-[30ch]" style={index(2)}>{hero.text}</p>
        </div>
        <div className="hero-actions settle landscape:on-photo" style={index(4)}>
          <ButtonLink href={hero.primary.href}>{hero.primary.label}</ButtonLink>
          <TextLink href={hero.secondary.href}>{hero.secondary.label}</TextLink>
          {hero.photo.placeholder && <p className="text-muted caption basis-full">Sample photograph</p>}
        </div>
      </div>
    </section>
  );
}
