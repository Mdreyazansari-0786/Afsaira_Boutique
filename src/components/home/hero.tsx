import { getImageProps } from "next/image";
import silkStacked from "@/assets/silk/hero-stacked.webp";
import silkWide from "@/assets/silk/hero-wide.webp";
import { ButtonLink, TextLink } from "@/components/ui/button-link";
import { hero } from "@/content/home";
import { HeroSilk } from "./hero-silk";

const index = (i: number) => ({ "--i": i }) as React.CSSProperties;

function SilkStill() {
  const common = { alt: "", sizes: "100vw", loading: "eager", fetchPriority: "high" } as const;
  const { props: stacked } = getImageProps({ ...common, src: silkStacked });
  const { props: wide } = getImageProps({ ...common, src: silkWide });
  return (
    <picture>
      <source media="(orientation: landscape)" srcSet={wide.srcSet} sizes="100vw" />
      {/* eslint-disable-next-line jsx-a11y/alt-text -- alt="" comes from getImageProps */}
      <img {...stacked} className="absolute inset-0 size-full object-cover object-right landscape:object-center" />
    </picture>
  );
}

export function Hero() {
  return (
    <section className="relative isolate flex min-h-svh flex-col justify-end overflow-hidden landscape:justify-center">
      <HeroSilk>
        <SilkStill />
      </HeroSilk>
      <div className="wrap relative pt-[43svh] pb-6 sm:portrait:pt-[58svh] landscape:pt-24 landscape:pb-14">
        <h1 className="display-1">
          {hero.lines.map((line, i) => (
            <span key={line} className="rise" style={index(i)}>
              <span>{line} </span>
            </span>
          ))}
        </h1>
        <p className="settle mt-6 max-w-[42ch] landscape:max-w-[32ch] landscape:xl:max-w-[42ch] landscape:lg:mt-9 lg:text-lg" style={index(0)}>
          {hero.text}
        </p>
        <div className="settle mt-7 flex flex-wrap items-center gap-x-8 gap-y-3 landscape:lg:mt-10" style={index(1)}>
          <ButtonLink href={hero.primary.href}>{hero.primary.label}</ButtonLink>
          <TextLink href={hero.secondary.href}>{hero.secondary.label}</TextLink>
        </div>
      </div>
    </section>
  );
}
