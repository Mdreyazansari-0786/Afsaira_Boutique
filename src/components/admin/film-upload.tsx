"use client";

import { useState } from "react";
import { send } from "@/components/account/send";
import { Problem } from "@/components/ui/field";
import { explainToStaff, useAction } from "./use-action";

type Ticket = { url: string; fields: Record<string, string | number>; publicId: string };

/** Sends the file straight to Cloudinary, because a film is too large for our own server. */
const upload = ({ url, fields }: Ticket, file: File, onProgress: (share: number) => void) =>
  new Promise<boolean>((resolve) => {
    const body = new FormData();
    for (const [name, value] of Object.entries(fields)) body.set(name, String(value));
    body.set("file", file);
    const request = new XMLHttpRequest();
    request.open("POST", url);
    request.upload.onprogress = (event) => event.lengthComputable && onProgress(event.loaded / event.total);
    request.onload = () => resolve(request.status === 200);
    request.onerror = request.onabort = () => resolve(false);
    request.send(body);
  });

export function FilmUpload({ shape, label, has, most }: { shape: "wide" | "tall"; label: string; has: boolean; most: number }) {
  const { run, busy, errors, saved } = useAction("homepage.film");
  const [share, setShare] = useState<number | null>(null);
  const [error, setError] = useState("");

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setError("");
    if (file.size > most) return setError(`This film is ${Math.round(file.size / 1e6)} MB. Use at most ${Math.round(most / 1e6)} MB.`);
    setShare(0);
    const ticket = await send("/api/admin/film", "POST");
    const arrived = ticket.ok && (await upload(ticket.data as Ticket, file, setShare));
    setShare(null);
    if (!ticket.ok) return setError(ticket.code === "closed" ? "Cloudinary is not connected yet. See Set-up." : explainToStaff(ticket.code));
    if (!arrived) return setError("The film did not arrive. Use an MP4, MOV or WebM file and try again.");
    await run({ shape, publicId: (ticket.data as Ticket).publicId });
  };

  const working = share !== null || busy;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-6">
        <label className={`btn btn-small ${working ? "cursor-wait" : "cursor-pointer"}`}>
          <input
            type="file" accept="video/mp4,video/quicktime,video/webm" className="sr-only" disabled={working}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              void choose(file);
            }}
          />
          {share !== null ? `Uploading ${Math.round(share * 100)}%` : busy ? "Checking…" : label}
        </label>
        {has && !working && <button type="button" onClick={() => run({ shape, publicId: null })} className="text-muted min-h-11 cursor-pointer"><span className="stitch-link" data-on="">Take it off</span></button>}
      </div>
      <p role="status" className="mt-2 empty:hidden">{saved && !working ? "Saved. The homepage shows it now." : ""}</p>
      <div role="alert"><Problem name={`film-${shape}`} message={error || errors.form || errors.publicId} /></div>
    </div>
  );
}
