"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowIcon, PauseIcon, PlayIcon } from "@/components/ui/icons";
import type { StackPhoto } from "./photo-stack";

const DWELL = 3800;
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Real photographs standing in a ring that turns in 3D. Drag it, use the
 * buttons, or leave it to turn by itself. Plain CSS 3D: the pictures are normal
 * images, the first one shows without JavaScript, and nothing runs while the
 * ring is still or off screen.
 */
export function PhotoRing({ photos, label, note }: { photos: StackPhoto[]; label: string; note?: string }) {
  const step = 360 / photos.length;
  const stage = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);
  const motion = useRef({ angle: 0, target: 0, tiltX: 0, tiltY: 0, aimX: 0, aimY: 0, frame: 0, last: 0 });
  const drag = useRef<{ x: number; speed: number; time: number } | null>(null);
  const [playing, setPlaying] = useState(true);

  const draw = useCallback(() => {
    const m = motion.current;
    if (!ring.current) return;
    ring.current.style.setProperty("--turn", `${(m.angle + m.tiltY).toFixed(3)}deg`);
    ring.current.style.setProperty("--lean", `${m.tiltX.toFixed(3)}deg`);
    // Photographs fade towards the page colour as they turn away
    [...ring.current.children].forEach((panel, i) => {
      const facing = Math.cos(((i * step + m.angle) * Math.PI) / 180);
      (panel as HTMLElement).style.setProperty("--shade", ((1 - facing) * 0.42).toFixed(3));
    });
  }, [step]);

  const run = useCallback(() => {
    const m = motion.current;
    if (m.frame) return;
    m.last = performance.now();
    const tick = (now: number) => {
      const elapsed = Math.min(now - m.last, 50) / 1000;
      m.last = now;
      const ease = reducedMotion() ? 1 : 1 - Math.exp(-elapsed * (drag.current ? 24 : 3.4));
      m.angle += (m.target - m.angle) * ease;
      m.tiltX += (m.aimX - m.tiltX) * ease;
      m.tiltY += (m.aimY - m.tiltY) * ease;
      const moving = Math.abs(m.target - m.angle) + Math.abs(m.aimX - m.tiltX) + Math.abs(m.aimY - m.tiltY) > 0.02;
      if (!moving && !drag.current) m.angle = m.target;
      draw();
      m.frame = moving || drag.current ? requestAnimationFrame(tick) : 0;
    };
    m.frame = requestAnimationFrame(tick);
  }, [draw]);

  const turn = useCallback(
    (direction: 1 | -1) => {
      motion.current.target = (Math.round(motion.current.target / step) - direction) * step;
      run();
    },
    [run, step],
  );

  useEffect(() => {
    const m = motion.current;
    return () => {
      cancelAnimationFrame(m.frame);
      m.frame = 0;
    };
  }, []);

  useEffect(() => {
    if (!playing || reducedMotion() || !stage.current) return;
    let visible = false;
    const observer = new IntersectionObserver(([entry]) => (visible = entry?.isIntersecting ?? false));
    observer.observe(stage.current);
    const timer = window.setInterval(() => {
      if (visible && !document.hidden && !drag.current) turn(1);
    }, DWELL);
    return () => {
      window.clearInterval(timer);
      observer.disconnect();
    };
  }, [playing, turn]);

  const release = () => {
    if (!drag.current) return;
    const m = motion.current;
    m.target = Math.round((m.target + drag.current.speed * 180) / step) * step;
    drag.current = null;
    run();
  };

  const button =
    "bg-page/85 grid size-11 cursor-pointer place-items-center border border-current transition-transform duration-150 ease-out active:scale-95";

  return (
    <div role="group" aria-roledescription="carousel" aria-label={label}>
      <div
        ref={stage}
        className="ring-stage"
        onPointerDown={(event) => {
          if (event.button !== 0) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { x: event.clientX, speed: 0, time: event.timeStamp };
          run();
        }}
        onPointerMove={(event) => {
          const m = motion.current;
          if (drag.current) {
            const moved = (event.clientX - drag.current.x) * 0.28;
            const time = Math.max(event.timeStamp - drag.current.time, 1);
            m.target += moved;
            drag.current = { x: event.clientX, speed: moved / time, time: event.timeStamp };
          } else if (event.pointerType === "mouse" && !reducedMotion()) {
            const box = event.currentTarget.getBoundingClientRect();
            m.aimY = ((event.clientX - box.left) / box.width - 0.5) * 12;
            m.aimX = ((event.clientY - box.top) / box.height - 0.5) * -7;
            run();
          }
        }}
        onPointerUp={release}
        onPointerCancel={release}
        onPointerLeave={() => {
          motion.current.aimX = 0;
          motion.current.aimY = 0;
          run();
        }}
      >
        <div ref={ring} className="ring-turn">
          {photos.map((photo, i) => (
            <div
              key={photo.image.src}
              className="ring-panel"
              style={{ "--at": `${i * step}deg`, "--shade": (1 - Math.cos((i * step * Math.PI) / 180)) * 0.42 } as React.CSSProperties}
            >
              <Image
                src={photo.image}
                alt={photo.alt ?? ""}
                fill
                draggable={false}
                preload={i === 0}
                loading={i === 0 ? undefined : "lazy"}
                sizes="(orientation: landscape) 27vw, 58vw"
                className="object-cover select-none"
                style={{ objectPosition: photo.position }}
              />
            </div>
          ))}
        </div>
      </div>
      <div className="ring-controls">
        <button type="button" aria-label="Previous photograph" className={button} onClick={() => turn(-1)}>
          <ArrowIcon className="size-5 rotate-180" />
        </button>
        <button type="button" aria-label={playing ? "Stop turning" : "Start turning"} className={`${button} motion-reduce:hidden`} onClick={() => setPlaying(!playing)}>
          {playing ? <PauseIcon /> : <PlayIcon />}
        </button>
        <button type="button" aria-label="Next photograph" className={button} onClick={() => turn(1)}>
          <ArrowIcon />
        </button>
        {note && <p className="text-muted ml-2 self-center text-[0.9375rem]">{note}</p>}
      </div>
    </div>
  );
}
