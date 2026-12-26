import Image from "next/image";
import { ButtonLink, TextLink } from "@/components/ui/button-link";
import { hero } from "@/content/home";

const index = (i: number) => ({ "--i": i }) as React.CSSProperties;

/** Photograph beside the headline on wide screens, above it on phones. */
export function Hero() {
  const { photo } = hero;
  return (
    <section className="relative flex min-h-svh flex-col pt-18 landscape:justify-center">
      <div className="relative h-[42svh] shrink-0 overflow-hidden sm:portrait:h-[50svh] landscape:absolute landscape:top-18 landscape:right-0 landscape:bottom-0 landscape:h-auto landscape:w-[46%]">
        <Image
          src={photo.image}
          alt={photo.alt}
          fill
          preload
          placeholder="blur"
          sizes="(orientation: landscape) 46vw, 100vw"
          className="hero-photo object-cover"
          style={{ objectPosition: photo.position }}
        />
        {photo.placeholder && (
          <p className="on-espresso placeholder-tag absolute right-4 bottom-4">Sample photograph</p>
        )}
      </div>
      <div className="wrap relative w-full pt-6 pb-8 landscape:py-8">
        <div className="landscape:w-[50%]">
          <h1 className="display-1 landscape:text-[min(clamp(3rem,8.4vw,9rem),16svh)]">
            {hero.lines.map((line, i) => (
              <span key={line} className="rise" style={index(i)}>
                <span>{line} </span>
              </span>
            ))}
          </h1>
          <p className="settle mt-4 max-w-[42ch] sm:mt-6 landscape:mt-[min(2.25rem,3.5svh)] lg:text-lg" style={index(0)}>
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
