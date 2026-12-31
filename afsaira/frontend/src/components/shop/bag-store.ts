"use client";

import { useSyncExternalStore } from "react";
import { z } from "@/shared/zod";
import { lineKey, lineShape, MOST_LINES, type Line } from "@/shared/shop/bag";
import { MOST_OF_ONE } from "@/shared/shop/product";

/**
 * The bag and the wishlist, kept in this browser. They hold what was chosen and
 * nothing about its price: that always comes fresh from the server.
 */
function kept<T>(key: string, shape: z.ZodType<T>, empty: T) {
  let text: string | null | undefined;
  let value = empty;
  const listeners = new Set<() => void>();
  const read = () => {
    let now: string | null = null;
    try {
      now = localStorage.getItem(key);
    } catch {
      return value; // Storage is blocked: it lasts as long as the page
    }
    if (now !== text) {
      text = now;
      try {
        const parsed = shape.safeParse(JSON.parse(now ?? "null"));
        value = parsed.success ? parsed.data : empty;
      } catch {
        value = empty;
      }
    }
    return value;
  };
  const save = (next: T) => {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      text = undefined;
    } catch {
      value = next;
    }
    listeners.forEach((listener) => listener());
  };
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    window.addEventListener("storage", listener);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", listener);
    };
  };
  return { read, save, use: () => useSyncExternalStore(subscribe, read, () => empty) };
}

const bag = kept<Line[]>("afsaira-bag", z.array(lineShape).max(MOST_LINES), []);
const wishes = kept<string[]>("afsaira-wishlist", z.array(z.string().regex(/^[\w-]{1,64}$/)).max(60), []);

export const useBag = bag.use;
/** The last bag that was read, for code that runs after a click. */
export const readBag = bag.read;

export function addToBag(line: Line, most = MOST_OF_ONE) {
  const lines = bag.read();
  const same = lines.find((other) => lineKey(other) === lineKey(line));
  if (!same && lines.length >= MOST_LINES) return false;
  const quantity = Math.min(MOST_OF_ONE, most, (same?.quantity ?? 0) + line.quantity);
  bag.save(same ? lines.map((other) => (other === same ? { ...other, quantity } : other)) : [...lines, { ...line, quantity }]);
  return true;
}
export const setQuantity = (line: Line, quantity: number) =>
  bag.save(bag.read().map((other) => (lineKey(other) === lineKey(line) ? { ...other, quantity: Math.max(1, Math.min(MOST_OF_ONE, quantity)) } : other)));
export const removeLine = (line: Line) => bag.save(bag.read().filter((other) => lineKey(other) !== lineKey(line)));
export const emptyBag = () => bag.save([]);

export const useWishes = wishes.use;
const WISHED = "afsaira-wished";
export type Wished = { name: string; kept: boolean };
/** Keeps a piece or lets it go, and says so at the foot of the screen. */
export function toggleWish(id: string, name: string) {
  const now = wishes.read();
  const kept = !now.includes(id);
  wishes.save(kept ? [id, ...now].slice(0, 60) : now.filter((other) => other !== id));
  window.dispatchEvent(new CustomEvent<Wished>(WISHED, { detail: { name, kept } }));
}
export const forgetWishes = (ids: string[]) => wishes.save(wishes.read().filter((id) => !ids.includes(id)));
export function onWished(listener: (wished: Wished) => void) {
  const hear = (event: Event) => listener((event as CustomEvent<Wished>).detail);
  window.addEventListener(WISHED, hear);
  return () => window.removeEventListener(WISHED, hear);
}

const OPEN = "afsaira-open-bag";
export const openBag = () => window.dispatchEvent(new Event(OPEN));
export function onOpenBag(listener: () => void) {
  window.addEventListener(OPEN, listener);
  return () => window.removeEventListener(OPEN, listener);
}
