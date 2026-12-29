"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import { keepPace } from "./pace";
import { makeSequins } from "./sequins-material";

type Props = { active: boolean; onReady: () => void; onFail: () => void };

function Cloud({ onReady, onSlow, onFail }: Omit<Props, "active"> & { onSlow: () => void }) {
  const sequins = useMemo(() => makeSequins(190), []);
  const { width, height } = useThree((state) => state.size);
  const [pace] = useState(keepPace);
  const mouse = useRef({ x: 0, y: 0, toX: 0, toY: 0 });
  useEffect(() => sequins.dispose, [sequins]);
  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      mouse.current.toX = 1 - (event.clientX / window.innerWidth) * 2;
      mouse.current.toY = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);
  useFrame((_, delta) => {
    pace(delta, { onReady, onSlow, onFail });
    const step = Math.min(delta, 0.05);
    const m = mouse.current;
    const ease = 1 - Math.exp(-step * 2.4);
    m.x += (m.toX - m.x) * ease;
    m.y += (m.toY - m.y) * ease;
    sequins.draw(step, m.x, m.y, width / Math.max(1, height));
  });
  return <mesh geometry={sequins.geometry} material={sequins.material} frustumCulled={false} dispose={null} />;
}

export default function SequinsCanvas({ active, ...props }: Props) {
  const [dpr, setDpr] = useState(() => Math.min(window.devicePixelRatio, 1.5));
  return (
    <Canvas
      flat frameloop={active ? "always" : "never"} dpr={dpr} style={{ pointerEvents: "none" }}
      gl={{ alpha: true, antialias: true, depth: false, stencil: false, powerPreference: "low-power" }}
      onCreated={({ gl }) => gl.domElement.addEventListener("webglcontextlost", props.onFail, { once: true })}
    >
      <Cloud {...props} onSlow={() => setDpr((now) => Math.max(now * 0.6, 0.6))} />
    </Canvas>
  );
}
