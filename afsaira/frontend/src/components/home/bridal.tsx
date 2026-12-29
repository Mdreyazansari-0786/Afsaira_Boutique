import Image from "next/image";
import { ButtonLink } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";
import { bridal } from "@/content/home";

/** The dark campaign page: embroidery behind, and three photographs that fan out in front of it as you scroll. */
export function Bridal() {
  const { title, text, link, second, cloth, photos } = bridal;
  return (
    <section data-dark className="campaign on-espresso">
      <div className="campaign-back" aria-hidden="true">
        <div data-parallax className="absolute -inset-y-[6%] inset-x-0"><Image src={cloth} alt="" fill sizes="100vw" className="object-cover" /></div>
      </div>
      <div className="wrap campaign-body">
        <div className="campaign-words">
          <h2 className="display-1">
            <span data-lines className="block">{title[0]}</span>
            <span data-lines className="text-accent block italic">{title[1]}</span>
          </h2>
          <p data-reveal className="lead text-muted mt-7 max-w-[42ch]">{text}</p>
          <div data-reveal className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
            <ButtonLink href={link.href}>{link.label}</ButtonLink>
            <TextLink href={second.href}>{second.label}</TextLink>
          </div>
        </div>
        <div data-tilt="deep" className="fan">
          {photos.map(({ image, alt, position }) => (
            <div key={image.src} className="fan-photo"><Image src={image} alt={alt} fill sizes="(min-width: 64rem) 24vw, 56vw" className="object-cover" style={{ objectPosition: position }} /></div>
          ))}
        </div>
      </div>
    </section>
  );
}
