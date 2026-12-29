"use client";

import type { ActionName } from "@/shared/admin/shapes";
import { useAction } from "./use-action";

type Props = {
  action: Extract<ActionName, "showcase.order" | "picture.order" | "category.order">; fixed?: Record<string, unknown>;
  /** Everything in the list, in its present order. */
  ids: string[]; id: string; about: string;
};

/** Moves one item a place forward or back. Works with a keyboard, a mouse and a finger alike. */
export function Reorder({ action, fixed, ids, id, about }: Props) {
  const { run, busy, errors } = useAction(action);
  const at = ids.indexOf(id);
  const move = (by: number) => {
    const order = [...ids];
    order.splice(at, 1);
    order.splice(at + by, 0, id);
    void run({ ...fixed, order });
  };
  const step = (by: number, label: string) => (
    <button type="button" disabled={busy || !ids[at + by]} onClick={() => move(by)} className="min-h-11 cursor-pointer font-medium disabled:cursor-default disabled:opacity-40">
      <span className="stitch-link" data-on="">{label}<span className="sr-only">, {about}</span></span>
    </button>
  );
  if (ids.length < 2) return null;
  return (
    <div className="flex flex-wrap gap-x-5">
      {step(-1, "Earlier")}
      {step(1, "Later")}
      <p role="alert" className="text-problem basis-full font-medium empty:hidden">{errors.form ?? ""}</p>
    </div>
  );
}
