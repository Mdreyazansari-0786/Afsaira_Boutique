import Image from "next/image";
import Link from "next/link";
import { ArrowIcon } from "@/components/ui/icons";
import { bespoke } from "@/content/home";
import type { StackPhoto } from "@/components/three-d/photo-stack";
import { visitTypes, type VisitType } from "@/lib/booking/slots";

const ways: VisitType[] = ["store", "home"];
const photos: Record<VisitType, StackPhoto> = bespoke.photos;

/** Custom stitching: the two ways to meet AFSAIRA, and what follows. */
export function Bespoke() {
  return (
    <section className="on-blush">
      <div className="wrap py-section">
        <div className="spread items-end">
          <h2 data-lines className="display-1 col-span-full lg:col-span-8">{bespoke.title}</h2>
          <p data-reveal className="lead col-span-full max-w-[36ch] lg:col-span-4">{bespoke.text}</p>
        </div>
        <ul className="mt-head grid gap-x-column gap-y-12 md:grid-cols-2">
          {ways.map((way, i) => (
            <li key={way} className={i ? "md:mt-24" : ""}>
              <Link href={`/custom-stitching?visit=${way}`} className="card-link group block">
                <div data-turn={i ? "right" : "left"}>
                  <div data-tilt="card" className="relative aspect-5/4 overflow-hidden">
                    <Image src={photos[way].image} alt="" fill sizes="(min-width: 48rem) 45vw, 92vw" className="card-photo object-cover" style={{ objectPosition: photos[way].position }} />
                  </div>
                </div>
                <h3 className="mt-6 flex items-center justify-between gap-6">
                  <span className="display-3"><span className="stitch-link">{visitTypes[way].label}</span></span>
                  <ArrowIcon className="size-6 shrink-0 transition-transform duration-(--state) ease-out hoverable:group-hover:translate-x-1.5" />
                </h3>
                <p className="text-muted mt-2 max-w-[42ch]">{visitTypes[way].text}</p>
              </Link>
            </li>
          ))}
        </ul>
        <ol className="mt-section grid gap-x-column gap-y-9 sm:grid-cols-3">
          {bespoke.steps.map((step, i) => (
            <li key={step.title} data-reveal className="border-gold border-t pt-5">
              <h3 className="font-serif text-3xl"><span className="text-muted mr-3 italic">{i + 1}</span>{step.title}</h3>
              <p className="text-muted mt-2 max-w-[36ch]">{step.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
