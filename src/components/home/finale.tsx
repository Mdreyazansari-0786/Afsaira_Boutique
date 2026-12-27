import { ButtonLink } from "@/components/ui/button";
import { TextLink } from "@/components/ui/text-link";
import { finale } from "@/content/home";
import { CampaignPhoto } from "./campaign-photo";

/**
 * The last picture of the page, across the whole width. Its cloth moves in 3D and
 * ends in a cut-out hem, which hangs over the foot of the website. Placing is in
 * globals.css, under "Finale".
 */
export function Finale() {
  return (
    <section data-dark className="finale bg-aubergine">
      <div className="finale-scene">
        <div className="finale-picture">
          <CampaignPhoto image={finale.photo.image} alt={finale.photo.alt} cloth={finale.photo.cloth} sizes="(orientation: landscape) 100vw, 120vw" />
        </div>
      </div>
      <div className="finale-copy wrap">
        <div className="finale-words on-photo">
          <h2 className="finale-title">{finale.lines.map((line) => <span key={line} className="block">{line} </span>)}</h2>
          <p className="lead max-w-[min(34ch,34cqw)] portrait:max-w-[30ch]">{finale.text}</p>
        </div>
        <div className="finale-actions on-photo">
          <ButtonLink href={finale.primary.href}>{finale.primary.label}</ButtonLink>
          <TextLink href={finale.secondary.href}>{finale.secondary.label}</TextLink>
          {finale.photo.placeholder && <p className="text-muted caption basis-full">Sample photograph</p>}
        </div>
      </div>
    </section>
  );
}
