import { ButtonLink } from "@/components/ui/button";
import { PhotoStack } from "@/components/three-d/photo-stack";
import { Section, SectionHeading } from "@/components/ui/section";
import { stitching } from "@/content/home";

export function Stitching() {
  return (
    <Section tone="burgundy" className="grid items-center gap-x-column gap-y-14 lg:grid-cols-[1fr_1.05fr]">
      <div data-turn="left" className="mx-auto w-full max-w-md lg:max-w-xl">
        <PhotoStack photos={stitching.photos} sizes="(min-width: 64rem) 32vw, 70vw" />
      </div>
      <div>
        <SectionHeading title={stitching.title} />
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
    </Section>
  );
}
