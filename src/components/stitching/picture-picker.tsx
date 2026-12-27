"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { Notice } from "@/components/ui/notice";
import { errorId, Problem } from "@/components/ui/field";
import { pictureLimits } from "@/lib/enquiry/options";
import type { Picture } from "./draft-store";
import { Tick, type Form } from "./fields";
import { addPictures, removePicture, sendPicture } from "./upload-pictures";

const words = { sending: "Uploading", checking: "Checking", stored: "Uploaded", failed: "Not uploaded" } as const;

function Tile({ picture: p, number, onRemove }: { picture: Picture; number: number; onRemove: () => void }) {
  const busy = p.state === "sending" || p.state === "checking";
  return (
    <li className="min-w-0">
      <div data-tilt="card" className="stack-photo aspect-3/4">
        <Image src={p.thumb} alt={`Picture ${number}: ${p.name}`} fill unoptimized className={`object-cover ${p.state === "stored" ? "" : "opacity-60"}`} />
        <button
          type="button" aria-label={`Remove picture ${number}`} onClick={onRemove}
          className="on-aubergine absolute top-1.5 right-1.5 z-10 grid size-11 cursor-pointer place-items-center text-xl leading-none"
        >
          <span aria-hidden="true">×</span>
        </button>
        {busy && (
          <div
            role="progressbar" aria-label={`Uploading picture ${number}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={p.progress}
            className="upload-bar" style={{ "--sent": p.progress / 100 } as React.CSSProperties}
          />
        )}
      </div>
      <p className={`mt-2 caption ${p.state === "failed" ? "text-problem font-medium" : "text-muted"}`}>
        {words[p.state]}{p.state === "sending" && ` ${p.progress}%`}
      </p>
      {p.state === "failed" && (
        <>
          <p className="caption">{p.problem}</p>
          <button type="button" onClick={() => void sendPicture(p.id)} className="min-h-11 cursor-pointer">
            <span className="stitch-link" data-on="">Try again<span className="sr-only"> with picture {number}</span></span>
          </button>
        </>
      )}
    </li>
  );
}

export function PicturePicker({ form, pictures, open }: { form: Form; pictures: Picture[]; open: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [preparing, setPreparing] = useState(false);
  const [asked, setAsked] = useState(false);
  const [wrong, setWrong] = useState<string[]>([]);
  const agreed = form.draft.pictureConsent;
  const ready = pictures.filter((p) => p.state === "stored").length;

  if (!open) return <Notice>Pictures can be added once online booking is switched on. Nothing can be uploaded now.</Notice>;

  const add = async (files: File[]) => {
    setPreparing(true);
    setWrong([]);
    setWrong(await addPictures(files));
    setPreparing(false);
  };

  return (
    <div className="grid gap-8">
      <Tick form={asked && !agreed ? { ...form, errors: { ...form.errors, pictureConsent: "Please agree to this before you add pictures." } } : form} name="pictureConsent">
        I agree to AFSAIRA storing my pictures privately and using them, with any personal information they show, to answer this enquiry. I am allowed to share them.
      </Tick>
      <div>
        <p className="font-medium">Your pictures <span className="text-muted font-normal">(optional)</span></p>
        <p id="pictures-hint" className="text-muted max-w-[60ch] caption">
          Up to {pictureLimits.count} pictures of styles, necklines or fabrics you like. JPG, PNG or WebP, up to {pictureLimits.originalBytes / 1e6} MB each. No photographs of children, please.
        </p>
        <ul className="mt-4 grid grid-cols-2 gap-x-3 gap-y-5 sm:grid-cols-4">
          {pictures.map((picture, i) => (
            <Tile
              key={picture.id} picture={picture} number={i + 1}
              onRemove={() => {
                removePicture(picture.id);
                setWrong([]);
                input.current?.focus();
              }}
            />
          ))}
          {pictures.length < pictureLimits.count && (
            <li className="aspect-3/4">
              <label className="add-picture">
                <input
                  ref={input} type="file" accept={pictureLimits.types.join(",")} multiple disabled={preparing} aria-describedby="pictures-hint" className="sr-only"
                  onClick={(event) => {
                    if (agreed) return;
                    event.preventDefault();
                    setAsked(true);
                    document.querySelector<HTMLInputElement>("[name=pictureConsent]")?.focus();
                  }}
                  onChange={(event) => {
                    const files = [...(event.target.files ?? [])];
                    event.target.value = "";
                    if (files.length) void add(files);
                  }}
                />
                {preparing ? "Preparing…" : "Add pictures"}
              </label>
            </li>
          )}
        </ul>
        <div role="alert" id={errorId("pictures")}>
          {wrong.map((line) => <p key={line} className="text-problem caption mt-3 font-medium">{line}</p>)}
          <Problem name="pictures" message={form.errors.pictures} />
        </div>
        <p role="status" className="sr-only">{pictures.length ? `${ready} of ${pictures.length} pictures uploaded` : ""}</p>
      </div>
    </div>
  );
}
