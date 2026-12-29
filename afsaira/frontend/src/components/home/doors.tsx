import { ButtonLink } from "@/components/ui/button";
import { ways } from "@/content/home";
import { featuredProducts } from "./featured";
import { PassingPhotos } from "./passing-photos";

/**
 * Two doors that swing open towards the visitor: outfits to order and wear, and
 * outfits stitched for them. The hinges are in styles/home.css, under "Doors".
 */
export async function Doors() {
  const pieces = (await featuredProducts()).slice(0, 5).map((product) => product.pictures[0]);
  const doors = [{ id: "ready", ...ways.ready, photos: pieces, late: false }, { id: "made", ...ways.made, late: true }];
  return (
    <section aria-label={ways.title} className="doors on-photo">
      {doors.map(({ id, title, text, link, photos, late }) => (
        <div key={id} className="door">
          <PassingPhotos photos={photos} late={late} />
          <div className="door-words">
            <h2 className="door-title">{title}</h2>
            <p className="lead mt-5 max-w-[34ch]">{text}</p>
            <ButtonLink href={link.href} variant={late ? "outline" : undefined} className="mt-7">{link.label}</ButtonLink>
          </div>
        </div>
      ))}
    </section>
  );
}
