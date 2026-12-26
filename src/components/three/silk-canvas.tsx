"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { Mesh, ShaderMaterial } from "three";
import { createSilk, frameSilk, SILK_CAMERA } from "./silk";

type Props = {
  /** False while the hero is off screen: rendering stops completely. */
  active: boolean;
  /** Fewer vertices and pixels for phones. */
  light: boolean;
  onReady: () => void;
  /** Called when the device cannot keep up, or the graphics context is lost. */
  onFail: () => void;
};

const WARM_UP_FRAMES = 20;
const SAMPLE_FRAMES = 60;
const SLOWEST_AVERAGE = 1 / 26;

function Cloth({ light, onReady, onFail }: Omit<Props, "active">) {
  const mesh = useRef<Mesh>(null);
  const frames = useRef(0);
  const sampled = useRef(0);
  const { width, height } = useThree((state) => state.size);
  const frame = frameSilk(width / height, window.innerHeight > window.innerWidth);

  const silk = useMemo(
    () => createSilk({ segments: light ? [130, 72] : [220, 110] }),
    [light],
  );
  useEffect(() => () => silk.dispose(), [silk]);

  useFrame((state, delta) => {
    const cloth = mesh.current;
    if (!cloth) return;

    frames.current += 1;
    if (frames.current === 2) onReady();

    // Measure real speed once, then fall back to the still if it is not smooth
    if (frames.current > WARM_UP_FRAMES && frames.current <= WARM_UP_FRAMES + SAMPLE_FRAMES) {
      sampled.current += Math.min(delta, 0.25);
      if (frames.current === WARM_UP_FRAMES + SAMPLE_FRAMES && sampled.current / SAMPLE_FRAMES > SLOWEST_AVERAGE) {
        onFail();
        return;
      }
    }

    // Clamped, so the cloth does not jump after a pause
    const step = Math.min(delta, 0.05);
    const time = (cloth.material as ShaderMaterial).uniforms.uTime;
    if (time) time.value += step;

    const ease = 1 - Math.exp(-step * 2.5);
    cloth.rotation.y += (state.pointer.x * 0.07 - cloth.rotation.y) * ease;
    cloth.rotation.x += (-state.pointer.y * 0.035 - cloth.rotation.x) * ease;
  });

  return (
    <mesh
      ref={mesh}
      geometry={silk.geometry}
      material={silk.material}
      position={[frame.x, frame.y, 0]}
      scale={frame.scale}
      frustumCulled={false}
      dispose={null}
    />
  );
}

export default function SilkCanvas({ active, light, onReady, onFail }: Props) {
  return (
    <Canvas
      flat
      frameloop={active ? "always" : "never"}
      dpr={light ? [1, 1.25] : [1, 1.75]}
      camera={{ fov: SILK_CAMERA.fov, position: SILK_CAMERA.position }}
      gl={{ alpha: true, antialias: true, powerPreference: "low-power" }}
      eventSource={document.documentElement}
      eventPrefix="client"
      style={{ pointerEvents: "none" }}
      onCreated={({ gl }) => {
        gl.domElement.addEventListener("webglcontextlost", onFail, { once: true });
      }}
    >
      <Cloth light={light} onReady={onReady} onFail={onFail} />
    </Canvas>
  );
}
