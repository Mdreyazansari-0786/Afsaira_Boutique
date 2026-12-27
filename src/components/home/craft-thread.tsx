"use client";

import { m, LazyMotion, useScroll, useSpring } from "motion/react";
import { useRef } from "react";

const features = () => import("@/lib/motion-features").then((file) => file.default);

/** A gold thread that is drawn down the page as the five stages pass. */
export function CraftThread() {
  const line = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: line, offset: ["start 0.6", "end 0.6"] });
  const scaleY = useSpring(scrollYProgress, { stiffness: 90, damping: 26, restDelta: 0.0005 });
  return (
    <LazyMotion features={features} strict>
      <div ref={line} aria-hidden="true" className="craft-thread">
        <m.span style={{ scaleY }} />
      </div>
    </LazyMotion>
  );
}
