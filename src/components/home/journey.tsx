"use client";

import { LazyMotion, m, useReducedMotion } from "motion/react";
import Image, { type StaticImageData } from "next/image";
import { useEffect, useRef, useState } from "react";

const features = () => import("@/lib/motion-features").then((file) => file.default);
const EASE = [0.77, 0, 0.175, 1] as const;

type Step = { title: string; text: string; photo: { image: StaticImageData; alt: string; position?: string } };

/**
 * The steps on the right; on wide screens one tall picture stands on the left and
 * changes with the step you are reading, each new one drawn up over the last like
 * a cloth. All of them are there from the start, so none is ever blank. On phones every step has its own picture.
 */
export function Journey({ steps }: { steps: Step[] }) {
  const list = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);
  const still = useReducedMotion();

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((entry) => entry.isIntersecting && setActive(Number((entry.target as HTMLElement).dataset.step))),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    [...(list.current?.children ?? [])].forEach((step) => observer.observe(step));
    return () => observer.disconnect();
  }, []);

  return (
    <LazyMotion features={features} strict>
      <div className="mt-head grid gap-x-column lg:grid-cols-2">
        <div className="hidden lg:block">
          <div className="sticky top-24 h-[calc(100svh-8rem)] max-h-[54rem] overflow-hidden">
            {steps.map(({ title, photo }, i) => (
              <m.div
                key={title} aria-hidden={i !== active} className="absolute inset-0" initial={false}
                animate={still ? { opacity: i <= active ? 1 : 0 } : { clipPath: `inset(${i <= active ? 0 : 100}% 0% 0% 0%)` }}
                transition={{ duration: still ? 0.2 : 0.9, ease: EASE }}
              >
                <Image src={photo.image} alt={photo.alt} fill sizes="(min-width: 64rem) 46vw, 1px" className="object-cover" style={{ objectPosition: photo.position }} />
              </m.div>
            ))}
          </div>
        </div>
        <ol ref={list} className="lg:pl-4">
          {steps.map((step, i) => (
            <li key={step.title} data-step={i} data-active={i === active || undefined} className="journey-step">
              <div className={`relative mb-7 aspect-5/4 w-4/5 overflow-hidden lg:hidden ${i % 2 ? "ml-auto" : ""}`}>
                <Image src={step.photo.image} alt={step.photo.alt} fill sizes="(min-width: 64rem) 1px, 80vw" className="object-cover" style={{ objectPosition: step.photo.position }} />
              </div>
              <span aria-hidden="true" className="journey-number font-serif">{i + 1}</span>
              <div>
                <h3 className="display-2">{step.title}</h3>
                <p className="lead text-muted mt-3 max-w-[38ch]">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </LazyMotion>
  );
}
