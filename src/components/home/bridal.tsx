import Image from "next/image";
import { ButtonLink } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";
import { bridal } from "@/content/home";

/** The dark campaign page: three photographs at different depths, drifting apart as you scroll. */
export function Bridal() {
  const { title, text, link, second, back, front, small } = bridal;
  return (
    <section data-dark className="campaign on-espresso">
      <div className="campaign-back">
        <div data-parallax className="absolute -inset-y-[6%] inset-x-0">
          <Image src={back.image} alt={back.alt} fill sizes="100vw" className="object-cover" style={{ objectPosition: back.position }} />
        </div>
      </div>
      <div className="wrap campaign-body">
        <h2 className="display-1 campaign-title">
          <span data-lines className="block">{title[0]}</span>
          <span data-lines className="block italic">{title[1]}</span>
        </h2>
        <div className="campaign-front" data-depth="-0.08"><div data-unveil className="relative aspect-3/4 overflow-hidden"><Image src={front.image} alt={front.alt} fill sizes="(min-width: 64rem) 30vw, 66vw" className="object-cover" /></div></div>
        <div className="campaign-small" data-depth="-0.2"><div className="relative aspect-3/4 overflow-hidden"><Image src={small.image} alt={small.alt} fill sizes="(min-width: 64rem) 16vw, 36vw" className="object-cover" style={{ objectPosition: small.position }} /></div></div>
        <div className="campaign-words">
          <p data-reveal className="lead text-muted max-w-[40ch]">{text}</p>
          <div data-reveal className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-3">
            <ButtonLink href={link.href}>{link.label}</ButtonLink>
            <TextLink href={second.href}>{second.label}</TextLink>
          </div>
        </div>
      </div>
    </section>
  );
}
