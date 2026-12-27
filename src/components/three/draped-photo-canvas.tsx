"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Mesh, ShaderMaterial } from "three";
import { drapePhoto, type ClothShape } from "./draped-photo";

type Props = {
  /** The photograph, loaded, at its true size. */
  image: HTMLImageElement;
  shape: ClothShape;
  /** False while the picture is off screen: drawing stops completely. */
  active: boolean;
  /** Fewer points and pixels, for phones and tablets. */
  light: boolean;
  onReady: () => void;
  /** Called when the device cannot keep up, or the graphics context is lost. */
  onFail: () => void;
};

const WARM_UP = 20;
const SAMPLE = 60;
/** Seconds without movement at first, while the still picture gives way. */
const HOLD = 0.7;
/** Slower than this and the cloth is drawn with fewer pixels, then not at all. */
const SMOOTH = 1 / 45;
const TOO_SLOW = 1 / 26;

function Cloth({ image, shape, light, onReady, onSlow, onFail }: Omit<Props, "active"> & { onSlow: () => void }) {
  const mesh = useRef<Mesh>(null);
  const speed = useRef({ frames: 0, time: 0, reduced: false });
  const wind = useRef({ scroll: 0, x: 0, gust: 0, age: 0 });
  const drape = useMemo(() => drapePhoto(image, shape, light ? [120, 60] : [220, 110]), [image, shape, light]);
  useEffect(() => () => drape.dispose(), [drape]);

  useFrame((state, delta) => {
    const uniforms = (mesh.current?.material as ShaderMaterial | undefined)?.uniforms;
    if (!uniforms?.uTime || !uniforms.uAmount || !uniforms.uGust || !uniforms.uLook) return;

    const s = speed.current;
    s.frames += 1;
    if (s.frames === 2) onReady();
    if (s.frames > WARM_UP) s.time += Math.min(delta, 0.25);
    if (s.frames === WARM_UP + SAMPLE) {
      const average = s.time / SAMPLE;
      if (average > SMOOTH && !s.reduced) {
        onSlow();
        speed.current = { frames: 2, time: 0, reduced: true };
      } else if (average > TOO_SLOW) return onFail();
    }

    // Clamped, so the cloth does not jump after a pause
    const step = Math.min(delta, 0.05);
    const ease = (rate: number) => 1 - Math.exp(-step * rate);

    // Scrolling and a passing mouse stir the air a little
    const w = wind.current;
    const stir = Math.abs(window.scrollY - w.scroll) * 0.02 + Math.abs(state.pointer.x - w.x) * 2.5;
    w.scroll = window.scrollY;
    w.x = state.pointer.x;
    w.gust += (Math.min(stir, 0.9) - w.gust) * ease(stir > w.gust ? 4 : 0.9);

    uniforms.uGust.value = w.gust;
    uniforms.uTime.value += step * (1 + w.gust * 0.6);
    w.age += step;
    if (w.age > HOLD) uniforms.uAmount.value += (1 - uniforms.uAmount.value) * ease(0.9);
    uniforms.uLook.value.x += (state.pointer.x * 0.28 - uniforms.uLook.value.x) * ease(2.5);
    uniforms.uLook.value.y += (state.pointer.y * 0.16 - uniforms.uLook.value.y) * ease(2.5);
  });

  return <mesh ref={mesh} geometry={drape.geometry} material={drape.material} frustumCulled={false} dispose={null} />;
}

/** As sharp as the screen, up to a number of pixels that the device can fill smoothly. */
const sharpness = (light: boolean) => (light ? 1.5 : Math.min(1.5, Math.sqrt(3.4e6 / (window.innerWidth ** 2 * 1.04))));

export default function DrapedPhotoCanvas({ active, ...props }: Props) {
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio, sharpness(props.light)));
  return (
    <Canvas
      flat
      frameloop={active ? "always" : "never"}
      dpr={dpr}
      gl={{ alpha: true, antialias: false, powerPreference: "low-power" }}
      eventSource={document.documentElement}
      eventPrefix="client"
      style={{ pointerEvents: "none" }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", props.onFail, { once: true });
      }}
    >
      <Cloth {...props} onSlow={() => setDpr((now) => Math.max(now * 0.6, 0.75))} />
    </Canvas>
  );
}
