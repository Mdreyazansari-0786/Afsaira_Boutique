"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { focusFirstError } from "@/components/account/send";
import { shrinkPicture } from "@/components/stitching/shrink-picture";
import { errorId, Field, Problem } from "@/components/ui/field";
import { pictureLimits } from "@/lib/enquiry/options";
import { SelectField, type FormField } from "./action-form";
import { explainToStaff } from "./use-action";

/** Adds one picture to the gallery or the catalogue. It stays hidden until someone publishes it. */
export function ShowcaseUpload({ kind, fields }: { kind: "gallery" | "products"; fields: FormField[] }) {
  const router = useRouter();
  const prefix = useId();
  const form = useRef<HTMLFormElement>(null);
  const [refreshing, startRefresh] = useTransition();
  const [values, setValues] = useState<Record<string, string>>({});
  const [picture, setPicture] = useState<{ blob: Blob; url: string } | null>(null);
  const [permission, setPermission] = useState(false);
  const [recordId, setRecordId] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"" | "reading" | "sending" | "saved">("");
  const busy = state === "reading" || state === "sending" || refreshing;

  useEffect(() => () => { if (picture) URL.revokeObjectURL(picture.url); }, [picture]);

  const choose = async (file: File | undefined) => {
    if (!file) return;
    setState("reading");
    setErrors({});
    const blob = await shrinkPicture(file);
    setState("");
    if (!blob) return setErrors({ picture: "This picture could not be opened. Try a JPG or PNG." });
    setPicture({ blob, url: URL.createObjectURL(blob) });
  };

  const submit = async () => {
    if (!picture) return setErrors({ picture: "Choose a picture." });
    const id = recordId || crypto.randomUUID();
    setRecordId(id);
    setState("sending");
    setErrors({});
    const body = new FormData();
    const details = Object.fromEntries(fields.map(({ name }) => [name, values[name] ?? ""]));
    body.set("details", JSON.stringify({ kind, id, permission, details }));
    body.set("picture", picture.blob, "picture.jpg");
    try {
      const response = await fetch("/api/admin/showcase", { method: "POST", body, signal: AbortSignal.timeout(60_000) });
      const answer = (await response.json()) as { code?: string; errors?: Record<string, string> };
      if (response.ok) {
        setState("saved");
        setValues({});
        setPicture(null);
        setPermission(false);
        setRecordId("");
        return startRefresh(() => router.refresh());
      }
      setErrors({ form: explainToStaff(answer.code ?? ""), ...answer.errors });
    } catch {
      setErrors({ form: explainToStaff("offline") });
    }
    setState("");
    focusFirstError(form.current);
  };

  return (
    <form
      ref={form} noValidate className="grid gap-x-10 gap-y-6 md:grid-cols-[13rem_1fr]"
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) void submit();
      }}
    >
      <div>
        <label className="add-picture relative aspect-4/5 max-w-52 overflow-hidden">
          <input
            type="file" accept={pictureLimits.types.join(",")} className="sr-only" disabled={busy} aria-invalid={errors.picture ? true : undefined} aria-describedby={errors.picture ? errorId(`${prefix}picture`) : undefined}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = "";
              void choose(file);
            }}
          />
          {/* A preview from this computer, so there is nothing for next/image to optimise */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {picture ? <img src={picture.url} alt="The picture you chose. Press to choose another." className="absolute inset-0 size-full object-cover" /> : state === "reading" ? "Preparing…" : "Choose a picture"}
        </label>
        <Problem name={`${prefix}picture`} message={errors.picture} />
      </div>
      <div className="grid max-w-2xl content-start gap-5">
        <div className="grid gap-5 sm:grid-cols-2">
          {fields.map(({ name, label, options, wide, hint, optional, type, maxLength }) => {
            const shared = {
              id: `${prefix}${name}`, name, label, value: values[name] ?? "", error: errors[`details.${name}`],
              onChange: (value: string) => {
                setValues((now) => ({ ...now, [name]: value }));
                setErrors({});
                setState("");
              },
            };
            return options ? <SelectField key={name} {...shared} options={options} /> : (
              <Field key={name} {...shared} hint={hint} optional={optional} maxLength={maxLength} inputMode={type === "money" ? "numeric" : undefined} autoComplete="off" className={wide ? "col-span-full" : ""} />
            );
          })}
        </div>
        <div>
          <label className="flex cursor-pointer gap-3.5">
            <input type="checkbox" className="tick mt-0.5" checked={permission} aria-invalid={errors.permission ? true : undefined} aria-describedby={errors.permission ? errorId(`${prefix}permission`) : undefined} onChange={(event) => { setPermission(event.target.checked); setErrors({}); }} />
            <span>AFSAIRA made this and may use the picture. Any adult in it has agreed to be shown here, and it shows no child.</span>
          </label>
          <Problem name={`${prefix}permission`} message={errors.permission} />
        </div>
        <div className="flex flex-wrap items-center gap-x-5">
          <button type="submit" disabled={busy} className="btn btn-small cursor-pointer disabled:cursor-wait disabled:opacity-60">{state === "sending" ? "Uploading…" : "Add picture"}</button>
          <p role="status">{state === "saved" ? "Added below. It is hidden until you put it on the website." : ""}</p>
          <div role="alert" className="basis-full"><Problem name={`${prefix}form`} message={errors.form} /></div>
        </div>
      </div>
    </form>
  );
}
