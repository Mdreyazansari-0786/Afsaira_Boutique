"use client";

import { useSyncExternalStore } from "react";
import { emptyDraft, steps, type Draft } from "@/lib/enquiry/schema";

/** A reference picture on its way to storage, or already there. */
export type Picture = {
  id: string; name: string;
  /** A tiny copy to show on the page. */
  thumb: string;
  state: "sending" | "checking" | "stored" | "failed";
  /** How much has left this device, 0 to 100. */
  progress: number;
  problem?: string;
};

/**
 * Keeps the answers in this browser tab only, so a reload does not lose them.
 * They disappear when the tab closes, and are never sent until the customer
 * presses Send. Pictures are uploaded when they are added, after consent; here
 * we keep only their ids and tiny copies.
 */
type Saved = { draft: Draft; pictures: Picture[]; step: number; reached: number };

// A new name whenever the steps or answers change their meaning
const KEY = "afsaira-stitching-2";
const PICTURES = "afsaira-stitching-pictures";
const start: Saved = { draft: emptyDraft, pictures: [], step: 0, reached: 0 };
let current: Saved | null = null;
const listeners = new Set<() => void>();

const load = <T,>(key: string) => JSON.parse(sessionStorage.getItem(key) ?? "null") as T | null;
const keep = (key: string, value: unknown) => {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage is blocked or full: the form still works, without surviving a reload
  }
};
const stored = (pictures: Picture[]) => pictures.filter((p) => p.state === "stored");

function read(): Saved {
  if (current) return current;
  current = start;
  try {
    const saved = load<Partial<Saved>>(KEY);
    if (saved?.draft) {
      const pictures = load<Picture[]>(PICTURES) ?? [];
      const within = (n: unknown) => Math.min(Math.max(Math.trunc(Number(n)) || 0, 0), steps.length - 1);
      const draft = {
        ...emptyDraft, ...saved.draft, pictures: pictures.map((p) => p.id),
        // Consent is asked for afresh each time, except for pictures already uploaded with it
        pictureConsent: pictures.length > 0 && saved.draft.pictureConsent === true, guardian: false, consent: false, understood: false, updates: false,
      };
      current = { draft, pictures, step: within(saved.step), reached: within(saved.reached) };
    }
  } catch {
    // Storage is blocked or damaged: begin with an empty form
  }
  return current;
}

const tell = () => listeners.forEach((listener) => listener());

export function saveDraft(change: (saved: Saved) => Saved) {
  current = change(read());
  const { draft, step, reached } = current;
  keep(KEY, { draft, step, reached });
  tell();
}

/** Only pictures that are really stored become part of the answers. */
export function savePictures(change: (pictures: Picture[]) => Picture[]) {
  const saved = read();
  const pictures = change(saved.pictures);
  current = { ...saved, pictures, draft: { ...saved.draft, pictures: stored(pictures).map((p) => p.id) } };
  keep(PICTURES, stored(pictures));
  tell();
}

export const readDraft = read;

export function clearDraft() {
  current = start;
  keep(KEY, null);
  keep(PICTURES, null);
  tell();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const useDraft = () => useSyncExternalStore(subscribe, read, () => start);
