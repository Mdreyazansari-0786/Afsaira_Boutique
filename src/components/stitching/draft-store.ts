"use client";

import { useSyncExternalStore } from "react";
import { emptyDraft, steps, type Draft } from "@/lib/enquiry/schema";

/**
 * Keeps the answers in this browser tab only, so a reload does not lose them.
 * They disappear when the tab closes, and are never sent until the customer
 * presses Send. Pictures are not kept.
 */
type Saved = { draft: Draft; step: number; reached: number };

const KEY = "afsaira-stitching";
const start: Saved = { draft: emptyDraft, step: 0, reached: 0 };
let current: Saved | null = null;
const listeners = new Set<() => void>();

function read(): Saved {
  if (current) return current;
  current = start;
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Partial<Saved> | null;
    if (saved?.draft) {
      const within = (n: unknown) => Math.min(Math.max(Math.trunc(Number(n)) || 0, 0), steps.length - 1);
      // Consent is asked for afresh each time
      const draft = { ...emptyDraft, ...saved.draft, guardian: false, consent: false, understood: false, updates: false };
      current = { draft, step: within(saved.step), reached: within(saved.reached) };
    }
  } catch {
    // Storage is blocked or damaged: begin with an empty form
  }
  return current;
}

export function saveDraft(change: (saved: Saved) => Saved) {
  current = change(read());
  try {
    sessionStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // Storage is blocked: the form still works, without surviving a reload
  }
  listeners.forEach((listener) => listener());
}

export function clearDraft() {
  current = start;
  try {
    sessionStorage.removeItem(KEY);
  } catch {}
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const useDraft = () => useSyncExternalStore(subscribe, read, () => start);
