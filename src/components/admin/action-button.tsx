"use client";

import { useState } from "react";
import type { ActionName } from "@/lib/admin/shapes";
import { useAction } from "./use-action";

type Props = {
  action: ActionName; data: Record<string, unknown>; label: string;
  /** Read out after the label, when a page has several of the same button. */
  about?: string;
  /** Asks this first, for changes that are hard to take back. */
  sure?: string;
  look?: "button" | "link" | "quiet";
};

export function ActionButton({ action, data, label, about, sure, look = "link" }: Props) {
  const { run, busy, errors } = useAction(action);
  const [asking, setAsking] = useState(false);
  const hidden = about && <span className="sr-only"> {about}</span>;
  const press = async () => {
    if (sure && !asking) return setAsking(true);
    if (await run(data)) setAsking(false);
  };
  const link = (text: React.ReactNode, onClick: () => void, extra = "") => (
    <button type="button" disabled={busy} onClick={onClick} className={`min-h-11 cursor-pointer disabled:cursor-wait ${extra}`}>
      <span className="stitch-link" data-on="">{text}</span>
    </button>
  );
  return (
    <div className="flex flex-wrap items-center gap-x-5">
      {asking ? (
        <>
          <p className="basis-full">{sure}</p>
          {link(busy ? "Saving…" : `Yes, ${label.charAt(0).toLowerCase()}${label.slice(1)}`, press, "font-medium")}
          {link("No, keep it", () => setAsking(false))}
        </>
      ) : look === "button" ? (
        <button type="button" disabled={busy} onClick={press} className="btn btn-small cursor-pointer disabled:cursor-wait disabled:opacity-60">{busy ? "Saving…" : label}{hidden}</button>
      ) : (
        link(<>{busy ? "Saving…" : label}{hidden}</>, press, look === "quiet" ? "text-muted" : "font-medium")
      )}
      <p role="alert" className="text-problem basis-full font-medium empty:hidden">{errors.form ?? ""}</p>
    </div>
  );
}
