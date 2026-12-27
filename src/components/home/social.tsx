import Image from "next/image";
import { ButtonLink } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import fabricWall from "@/assets/photos/fabric-wall.webp";
import { site } from "@/config/site";
import { social } from "@/content/home";

export function Social() {
  const instagram = site.social.instagram as string | null;

  return (
    <section className="on-burgundy relative isolate flex min-h-[78svh] items-end overflow-hidden">
      <div data-unveil className="absolute inset-0 -z-10 overflow-hidden">
        <div data-parallax className="absolute inset-x-0 -inset-y-[7%]">
          <Image src={fabricWall} alt="" fill sizes="100vw" className="object-cover object-[50%_18%]" />
        </div>
      </div>
      <div className="on-burgundy w-full px-(--gutter) py-10 sm:w-auto sm:max-w-xl lg:py-14 lg:pr-16">
        <h2 data-lines className="display-3 lg:text-4xl">{social.title}</h2>
        <p className="text-muted mt-4">{social.text}</p>
        <p className="mt-6">
          {instagram ? (
            <ButtonLink href={instagram}>Follow AFSAIRA on Instagram</ButtonLink>
          ) : (
            <Badge>Instagram link to be added</Badge>
          )}
        </p>
      </div>
    </section>
  );
}
