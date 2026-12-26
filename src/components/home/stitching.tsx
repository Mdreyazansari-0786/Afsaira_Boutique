import { PhotoStack } from "@/components/three-d/photo-stack";
import { ButtonLink } from "@/components/ui/button-link";
import { stitching } from "@/content/home";

export function Stitching() {
  return (
    <section className="on-burgundy overflow-hidden">
      <div className="wrap grid items-center gap-x-16 gap-y-14 py-24 lg:grid-cols-[1fr_1.05fr] lg:py-36">
        <div data-turn="left" className="mx-auto w-full max-w-md lg:max-w-xl">
          <PhotoStack photos={stitching.photos} sizes="(min-width: 64rem) 32vw, 70vw" />
        </div>
        <div>
          <h2 data-lines className="display-2">{stitching.title}</h2>
          <ul className="mt-10 lg:mt-14">
            {stitching.options.map((option) => (
              <li key={option.title} data-reveal className="border-line border-t border-dashed py-7">
                <h3 className="display-3">{option.title}</h3>
                <p className="text-muted mt-2 max-w-[48ch]">{option.text}</p>
              </li>
            ))}
          </ul>
          <ButtonLink href={stitching.cta.href} className="mt-6">{stitching.cta.label}</ButtonLink>
        </div>
      </div>
    </section>
  );
}
