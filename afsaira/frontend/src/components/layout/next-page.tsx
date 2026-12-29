import Link from "next/link";
import { PhotoFrame } from "@/components/ui/card";
import { Section } from "@/components/ui/section";
import type { StackPhoto } from "@/components/three-d/photo-stack";

/** One large link to where a visitor would look next. */
export function NextPage({ title, href, photo }: { title: string; href: string; photo: StackPhoto }) {
  return (
    <Section seam space="band">
      <Link href={href} className="card-link group grid items-center gap-x-column gap-y-8 sm:grid-cols-12">
        <span className="sm:col-span-8">
          <span className="text-muted">Continue to</span>
          <span className="display-2 mt-2 block font-serif"><span className="stitch-link">{title}</span></span>
        </span>
        <span className="block sm:col-span-4">
          <PhotoFrame photo={photo.image} position={photo.position} sizes="(min-width: 40rem) 30vw, 100vw" shape="aspect-3/2" turn="right" />
        </span>
      </Link>
    </Section>
  );
}
