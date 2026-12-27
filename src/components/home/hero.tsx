import { ButtonLink } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";
import { PhotoRing } from "@/components/three-d/photo-ring";
import { hero } from "@/content/home";

const index = (i: number) => ({ "--i": i }) as React.CSSProperties;

/** Ring of photographs beside the headline on wide screens, above it on phones. */
export function Hero() {
  return (
    <section className="relative flex min-h-svh flex-col overflow-x-clip pt-18 landscape:justify-center">
      <div className="hero-ring relative shrink-0 pt-3 landscape:absolute landscape:inset-y-0 landscape:right-0 landscape:flex landscape:w-[54%] landscape:items-center landscape:pt-18">
        <div className="w-full">
          <PhotoRing photos={hero.photos} label="Outfits" note={hero.placeholder ? "Sample photographs" : undefined} />
        </div>
      </div>
      <div className="wrap pointer-events-none relative w-full pt-6 pb-8 landscape:py-8">
        <div className="*:pointer-events-auto landscape:w-[48%]">
          <h1 className="display-1 landscape:text-[min(clamp(3rem,8.4vw,9rem),16svh)]">
            {hero.lines.map((line, i) => (
              <span key={line} className="rise" style={index(i)}>
                <span>{line} </span>
              </span>
            ))}
          </h1>
          <p className="settle mt-4 max-w-[42ch] landscape:max-w-[min(42ch,38vw)] sm:mt-6 landscape:mt-[min(2.25rem,3.5svh)] lead" style={index(0)}>
            {hero.text}
          </p>
          <div className="settle mt-5 flex flex-wrap items-center gap-x-8 gap-y-3 sm:mt-7 landscape:mt-[min(2.5rem,4svh)]" style={index(1)}>
            <ButtonLink href={hero.primary.href}>{hero.primary.label}</ButtonLink>
            <TextLink href={hero.secondary.href}>{hero.secondary.label}</TextLink>
          </div>
        </div>
      </div>
    </section>
  );
}
