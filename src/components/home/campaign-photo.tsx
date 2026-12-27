"use client";

import dynamic from "next/dynamic";
import Image, { type StaticImageData } from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ClothShape } from "@/components/three/draped-photo";

const DrapedPhotoCanvas = dynamic(() => import("@/components/three/draped-photo-canvas"), { ssr: false });

type NavigatorHints = Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };

/** Without a graphics card the processor has to draw the cloth, and the page stalls. */
const WITHOUT_CARD = /swiftshader|llvmpipe|softpipe|software|basic render/i;

function canRun3D() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const nav = navigator as NavigatorHints;
  if (nav.connection?.saveData) return false;
  if ((nav.deviceMemory ?? 8) < 4 || (nav.hardwareConcurrency ?? 8) < 4) return false;
  try {
    const gl = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    const drawnBy = gl && String(gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return drawnBy !== null && !WITHOUT_CARD.test(drawnBy);
  } catch {
    return false;
  }
}

type Props = { image: StaticImageData; alt: string; sizes: string; cloth?: ClothShape };

/**
 * The campaign photograph. It shows at once as an ordinary picture. When the
 * picture comes near and the device can handle it, the cloth in it starts to move
 * in 3D. Otherwise, and for visitors who prefer reduced motion, it stays still.
 */
export function CampaignPhoto({ image, alt, sizes, cloth }: Props) {
  const still = useRef<HTMLImageElement>(null);
  const [source, setSource] = useState<HTMLImageElement | null>(null);
  const [light, setLight] = useState(false);
  const [ready, setReady] = useState(false);
  const [onScreen, setOnScreen] = useState(true);

  useEffect(() => {
    const picture = still.current;
    if (!cloth || !picture) return;
    let cancelled = false;
    let timer = 0;
    const begin = () => {
      timer = window.setTimeout(async () => {
        if (!canRun3D()) return;
        await picture.decode().catch(() => {});
        // The same file, from the browser's cache. The picture on the page can not
        // be used itself: with a srcset it does not tell its true size in pixels.
        const copy = new window.Image();
        copy.src = picture.currentSrc;
        await copy.decode().catch(() => {});
        if (cancelled || !copy.naturalWidth) return;
        setLight(window.innerWidth < 1024);
        setSource(copy);
      }, 300);
    };
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry?.isIntersecting ?? true));
    observer.observe(picture);
    // The 3D code is fetched only for visitors who come near the end of the page
    const arrival = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      arrival.disconnect();
      begin();
    }, { rootMargin: "50% 0px" });
    arrival.observe(picture);

    // Someone may switch reduced motion on while the page is open
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const stop = () => calm.matches && setSource(null);
    calm.addEventListener("change", stop);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      arrival.disconnect();
      calm.removeEventListener("change", stop);
      observer.disconnect();
    };
  }, [cloth]);

  const handleReady = useCallback(() => setReady(true), []);
  const handleFail = useCallback(() => {
    setReady(false);
    setSource(null);
  }, []);

  const live = ready && source !== null;
  // The picture leaves a moment after the canvas has drawn, so there is never a gap
  const leave = "opacity-0 transition-opacity delay-400 duration-200";
  return (
    <div data-cloth={live ? "moving" : "still"} className="absolute inset-0">
      <Image ref={still} src={image} alt={alt} fill sizes={sizes} className={`object-cover ${live ? leave : ""}`} />
      {source && cloth && (
        <div aria-hidden="true" className={`absolute inset-0 ${live ? "" : "opacity-0"}`}>
          <DrapedPhotoCanvas image={source} shape={cloth} active={onScreen} light={light} onReady={handleReady} onFail={handleFail} />
        </div>
      )}
    </div>
  );
}
