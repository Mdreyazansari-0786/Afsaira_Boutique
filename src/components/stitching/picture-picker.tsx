"use client";

import { useRef, useState } from "react";
import { pictureLimits } from "@/lib/enquiry/options";
import { shrinkPicture } from "./shrink-picture";

export type Picture = { id: string; name: string; blob: Blob; url: string };

export function PicturePicker({ pictures, onChange }: { pictures: Picture[]; onChange: (update: (now: Picture[]) => Picture[]) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const full = pictures.length >= pictureLimits.count;

  const add = async (files: File[]) => {
    const room = pictureLimits.count - pictures.length;
    setBusy(true);
    setMessage("");
    const failed: string[] = [];
    for (const file of files.slice(0, room)) {
      const blob = await shrinkPicture(file);
      if (blob) {
        const picture = { id: crypto.randomUUID(), name: file.name, blob, url: URL.createObjectURL(blob) };
        onChange((now) => [...now, picture].slice(0, pictureLimits.count));
      } else failed.push(file.name);
    }
    setBusy(false);
    setMessage(
      [
        failed.length ? `Could not open ${failed.join(", ")}. Try a JPG or PNG.` : "",
        files.length > room ? `You can add ${pictureLimits.count} pictures. The rest were left out.` : "",
      ].filter(Boolean).join(" "),
    );
  };

  return (
    <div>
      <p className="font-medium">Reference pictures <span className="text-muted font-normal">(optional)</span></p>
      <p id="pictures-hint" className="text-muted max-w-[60ch] text-[0.9375rem]">
        Up to {pictureLimits.count} pictures of styles, necklines or fabrics you like. Send only pictures you are allowed to share, and no photographs of children.
      </p>
      <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5">
        {pictures.map((picture, i) => (
          <li key={picture.id} data-tilt="card" className="stack-photo aspect-3/4">
            {/* A preview from the customer's own device, so there is nothing for next/image to optimise */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={picture.url} alt={`Picture ${i + 1}: ${picture.name}`} className="size-full object-cover" />
            <button
              type="button" aria-label={`Remove picture ${i + 1}`}
              onClick={() => {
                URL.revokeObjectURL(picture.url);
                onChange((now) => now.filter((p) => p.id !== picture.id));
                input.current?.focus();
              }}
              className="on-espresso absolute top-1.5 right-1.5 z-10 grid size-9 cursor-pointer place-items-center text-xl leading-none"
            >
              <span aria-hidden="true">×</span>
            </button>
          </li>
        ))}
        {!full && (
          <li className="aspect-3/4">
            <label className="add-picture">
              <input
                ref={input} type="file" accept={pictureLimits.types.join(",")} multiple disabled={busy} aria-describedby="pictures-hint"
                className="sr-only"
                onChange={(event) => {
                  const files = [...(event.target.files ?? [])];
                  event.target.value = "";
                  if (files.length) void add(files);
                }}
              />
              {busy ? "Preparing…" : "Add pictures"}
            </label>
          </li>
        )}
      </ul>
      <p role="status" className="text-problem mt-2 text-[0.9375rem] empty:hidden">{message}</p>
    </div>
  );
}
