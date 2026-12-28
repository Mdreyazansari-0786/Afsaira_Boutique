"use client";

import { useEffect } from "react";

/**
 * One place for every scroll effect. Sections stay plain HTML and opt in with
 * data attributes:
 *   data-lines     heading rises line by line
 *   data-reveal    block settles into place (siblings are staggered); "deal" stands it up in 3D, like a card
 *   data-words     statement inks in word by word while scrolling
 *   data-turn      block swings round in 3D as it scrolls in ("left" or "right")
 *   data-parallax  image drifts inside its frame
 *   data-depth     drifts slower (0.1) or faster (-0.1) than the page, from the top of its section
 *   data-unveil    photograph opens out from a smaller frame as it scrolls in
 *   data-draw      drawing or thread is stitched in while scrolling
 *   data-ink       labels of a drawing, appearing once its lines are there
 *
 * GSAP loads after the page is interactive. Only things still below the screen
 * are hidden, so nothing vanishes in front of a visitor, and without
 * JavaScript everything is simply visible.
 */
export function ScrollEffects() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    let revert: (() => void) | undefined;

    const start = async () => {
      const [{ gsap }, { ScrollTrigger }, { SplitText }] = await Promise.all([
        import("gsap"),
        import("gsap/ScrollTrigger"),
        import("gsap/SplitText"),
        document.fonts.ready,
      ]);
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger, SplitText);

      const root = document.getElementById("main");
      if (!root) return;
      const all = (selector: string) => [...root.querySelectorAll<HTMLElement>(selector)];
      const isBelow = (el: Element) => el.getBoundingClientRect().top > window.innerHeight * 0.92;

      const context = gsap.context(() => {
        all("[data-lines]").filter(isBelow).forEach((el) => {
          SplitText.create(el, {
            type: "lines",
            mask: "lines",
            linesClass: "split-line",
            autoSplit: true,
            // Only a heading may carry the whole sentence as its label
            aria: el.matches("h1, h2, h3, h4") ? "auto" : "none",
            onSplit: (split) =>
              gsap.from(split.lines, {
                yPercent: 105,
                duration: 0.95,
                ease: "power4.out",
                stagger: 0.08,
                scrollTrigger: { trigger: el, start: "top 86%", once: true },
              }),
          });
        });

        const blocks = all("[data-reveal]").filter(isBelow);
        if (blocks.length) {
          const dealt = (el: HTMLElement) => el.dataset.reveal === "deal";
          gsap.set(blocks, {
            opacity: 0, y: (_, el: HTMLElement) => (dealt(el) ? 70 : 26), rotationX: (_, el: HTMLElement) => (dealt(el) ? -32 : 0),
            transformPerspective: 1000, transformOrigin: "50% 100%",
          });
          ScrollTrigger.batch(blocks, {
            start: "top 90%",
            once: true,
            onEnter: (batch) =>
              gsap.to(batch, { opacity: 1, y: 0, rotationX: 0, duration: 0.9, ease: "power3.out", stagger: 0.07, clearProps: "all" }),
          });
        }

        all("[data-words]").filter(isBelow).forEach((el) => {
          const split = SplitText.create(el, { type: "words", aria: "none" });
          gsap.from(split.words, {
            // Pale, yet easy to read for those who do not scroll on
            opacity: 0.62,
            ease: "none",
            stagger: 0.1,
            scrollTrigger: { trigger: el, start: "top 88%", end: "top 42%", scrub: 0.4 },
          });
        });

        all("[data-turn]").filter(isBelow).forEach((el) => {
          gsap.fromTo(
            el,
            { rotationY: el.dataset.turn === "right" ? -24 : 24, rotationX: 10, z: -160, transformPerspective: 1200 },
            {
              rotationY: 0,
              rotationX: 0,
              z: 0,
              ease: "power1.out",
              scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "top 38%", scrub: 0.5 },
            },
          );
        });

        all("[data-parallax]").forEach((el) => {
          gsap.fromTo(
            el,
            { yPercent: -5 },
            {
              yPercent: 5,
              ease: "none",
              scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true },
            },
          );
        });

        all("[data-depth]").forEach((el) => {
          const section = el.closest("section") ?? el;
          gsap.to(el, {
            y: () => Number(el.dataset.depth) * section.getBoundingClientRect().height,
            ease: "none",
            scrollTrigger: { trigger: section, start: "top top", end: "bottom top", scrub: true, invalidateOnRefresh: true },
          });
        });

        all("[data-unveil]").filter(isBelow).forEach((el) => {
          gsap.fromTo(
            el,
            { clipPath: "inset(14% 12% 14% 12%)" },
            {
              clipPath: "inset(0% 0% 0% 0%)",
              ease: "power1.inOut",
              scrollTrigger: { trigger: el, start: "top 95%", end: "top 18%", scrub: 0.4 },
            },
          );
        });

        all("[data-draw]").forEach((el) => {
          gsap.fromTo(
            el,
            { strokeDashoffset: 1 },
            {
              strokeDashoffset: 0,
              ease: "none",
              scrollTrigger: {
                trigger: el.closest("[data-draw-area]") ?? el,
                start: el.dataset.draw === "long" ? "top 72%" : "top 85%",
                end: el.dataset.draw === "long" ? "bottom 72%" : "center 62%",
                scrub: 0.5,
              },
            },
          );
        });

        const inks = all("[data-ink]");
        if (inks.length) {
          gsap.from(inks, {
            opacity: 0,
            ease: "none",
            scrollTrigger: {
              trigger: inks[0]?.closest("[data-draw-area]"),
              start: "center 85%",
              end: "center 62%",
              scrub: 0.5,
            },
          });
        }
      }, root);

      revert = () => context.revert();
    };

    const idle = window.requestIdleCallback ?? ((run: () => void) => window.setTimeout(run, 200));
    idle(() => void start(), { timeout: 1500 });

    return () => {
      cancelled = true;
      revert?.();
    };
  }, []);

  return null;
}
