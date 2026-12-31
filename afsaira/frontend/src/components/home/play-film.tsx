"use client";

import { askForFilm, useAsked, useStillDevice } from "@/lib/film";

/** Seen only where the visitor's device keeps films still. Everywhere else the film runs by itself. */
export function PlayFilm() {
  const still = useStillDevice();
  const asked = useAsked();
  if (!still) return null;
  return <button type="button" className="hero-play eyebrow" onClick={() => askForFilm(!asked)}>{asked ? "Stop the film" : "Play the film"}</button>;
}
