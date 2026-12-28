"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { focusFirstError } from "@/components/account/send";
import { shrinkPicture } from "@/components/stitching/shrink-picture";
import { Checkbox, errorId, Field, Problem, SelectField } from "@/components/ui/field";
import { pictureLimits } from "@/lib/enquiry/options";
import type { FormField } from "./action-form";
import { explainToStaff } from "./use-action";

type Props = {
  kind: "gallery" | "products" | "picture" | "poster"; fields?: FormField[]; submit?: string; done?: string;
  /** The product that another picture belongs to. */
  product?: string;
};
const startValues = (fields: FormField[]) => Object.fromEntries(fields.map(({ name, start }) => [name, start ?? ""]));
const none: FormField[] = [];

/** Adds one picture to the gallery, the shop or the homepage. New gallery pictures and products stay hidden until someone publishes them. */
export function PictureUpload({ kind, fields = none, product, submit: label = "Add picture", done = "Added below. It is hidden until you put it on the website." }: Props) {
  const router = useRouter();
  const prefix = useId();
  const form = useRef<HTMLFormElement>(null);
  const [refreshing, startRefresh] = useTransition();
  const [values, setValues] = useState<Record<string, string>>(() => startValues(fields));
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
    body.set("details", JSON.stringify({ kind, id, permission, ...(product && { product }), details }));
    body.set("picture", picture.blob, "picture.jpg");
    try {
      const response = await fetch("/api/admin/showcase", { method: "POST", body, signal: AbortSignal.timeout(60_000) });
      const answer = (await response.json()) as { code?: string; errors?: Record<string, string> };
      if (response.ok) {
        setState("saved");
        setValues(startValues(fields));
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
        <div className="grid gap-5 empty:hidden sm:grid-cols-2">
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
        <Checkbox id={`${prefix}permission`} checked={permission} error={errors.permission} onChange={(on) => { setPermission(on); setErrors({}); }}>AFSAIRA made this and may use the picture. Any adult in it has agreed to be shown here, and it shows no child.</Checkbox>
        <div className="flex flex-wrap items-center gap-x-5">
          <Button type="submit" size="small" busy={busy}>{state === "sending" ? "Uploading…" : label}</Button>
          <p role="status">{state === "saved" ? done : ""}</p>
          <div role="alert" className="basis-full"><Problem name={`${prefix}form`} message={errors.form} /></div>
        </div>
      </div>
    </form>
  );
}
