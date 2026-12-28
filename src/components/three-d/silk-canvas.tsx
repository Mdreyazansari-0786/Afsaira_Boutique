"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { makeSilk } from "./silk-material";

type Props = {
  /** False while the band is off screen: drawing stops completely. */
  active: boolean;
  onReady: () => void;
  /** Called when the device cannot keep up, or the graphics context is lost. */
  onFail: () => void;
};

const WARM_UP = 20;
const SAMPLE = 60;
/** Slower than this and the silk is drawn with fewer pixels, then not at all. */
const SMOOTH = 1 / 45;
const TOO_SLOW = 1 / 26;

function Sheet({ onReady, onSlow, onFail }: Omit<Props, "active"> & { onSlow: () => void }) {
  const silk = useMemo(() => makeSilk(), []);
  const { width, height } = useThree((state) => state.size);
  const speed = useRef({ frames: 0, time: 0, reduced: false });
  const mouse = useRef({ x: 0, y: 0, seen: { x: 0, y: 0 }, stir: 0, scroll: 0 });
  useEffect(() => silk.dispose, [silk]);
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      mouse.current.seen = { x: (event.clientX / window.innerWidth) * 2 - 1, y: 1 - (event.clientY / window.innerHeight) * 2 };
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  useFrame((_, delta) => {
    const s = speed.current;
    s.frames += 1;
    if (s.frames === 3) onReady();
    if (s.frames > WARM_UP) s.time += Math.min(delta, 0.25);
    if (s.frames === WARM_UP + SAMPLE) {
      const average = s.time / SAMPLE;
      if (average > SMOOTH && !s.reduced) {
        onSlow();
        speed.current = { frames: 3, time: 0, reduced: true };
      } else if (average > TOO_SLOW) return onFail();
    }
    // Clamped, so the silk does not jump after a pause
    const step = Math.min(delta, 0.05);
    const ease = (rate: number) => 1 - Math.exp(-step * rate);
    const m = mouse.current;
    const push = Math.min(1, Math.abs(window.scrollY - m.scroll) * 0.02 + Math.hypot(m.seen.x - m.x, m.seen.y - m.y) * 0.8);
    m.scroll = window.scrollY;
    m.x += (m.seen.x - m.x) * ease(2.2);
    m.y += (m.seen.y - m.y) * ease(2.2);
    m.stir += (push - m.stir) * ease(push > m.stir ? 4 : 0.8);
    silk.draw({ step, stir: m.stir, x: m.x, y: m.y, aspect: width / Math.max(1, height) });
  });
  return <mesh geometry={silk.geometry} material={silk.material} frustumCulled={false} dispose={null} />;
}

export default function SilkCanvas({ active, ...props }: Props) {
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio, 1.25, Math.sqrt(2.2e6 / (window.innerWidth * window.innerHeight))));
  return (
    <Canvas
      flat frameloop={active ? "always" : "never"} dpr={dpr} style={{ pointerEvents: "none" }}
      gl={{ alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "low-power" }}
      onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", props.onFail, { once: true })}
    >
      <Sheet {...props} onSlow={() => setDpr((now) => Math.max(now * 0.6, 0.5))} />
    </Canvas>
  );
}
