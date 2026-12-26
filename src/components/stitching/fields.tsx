"use client";

import Image from "next/image";
import type { StackPhoto } from "@/components/three-d/photo-stack";
import { CheckIcon } from "@/components/ui/icons";
import type { Draft, Errors } from "@/lib/enquiry/schema";

/** What every step receives: the answers, a way to change them, and any messages. */
export type Form = { draft: Draft; set: (change: Partial<Draft>) => void; errors: Errors };
type TextKey = { [K in keyof Draft]: Draft[K] extends string ? K : never }[keyof Draft];
type FlagKey = { [K in keyof Draft]: Draft[K] extends boolean ? K : never }[keyof Draft];

const errorId = (name: string) => `${name}-error`;
const hintId = (name: string) => `${name}-hint`;
const describe = (name: string, hint: unknown, error?: string) =>
  [hint ? hintId(name) : "", error ? errorId(name) : ""].filter(Boolean).join(" ") || undefined;

export function Problem({ name, message }: { name: string; message?: string }) {
  if (!message) return null;
  return <p id={errorId(name)} className="text-problem mt-1.5 text-[0.9375rem] font-medium">{message}</p>;
}

type FieldProps = {
  name: string; label: string; value: string; onChange: (value: string) => void;
  hint?: string; error?: string; optional?: boolean; suffix?: string; rows?: number; className?: string;
} & Pick<React.ComponentProps<"input">, "type" | "inputMode" | "autoComplete" | "maxLength" | "min" | "max" | "placeholder">;

export function Field({ name, label, value, onChange, hint, error, optional, suffix, rows, className = "", ...input }: FieldProps) {
  const shared = {
    id: name, name, value, "aria-invalid": error ? true : undefined, "aria-describedby": describe(name, hint, error),
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(event.target.value),
  } as const;
  return (
    <div className={className}>
      <label htmlFor={name} className="font-medium">
        {label}
        {optional && <span className="text-muted font-normal"> (optional)</span>}
      </label>
      {hint && <p id={hintId(name)} className="text-muted text-[0.9375rem]">{hint}</p>}
      <div className="relative mt-2">
        {rows ? (
          <textarea {...shared} rows={rows} maxLength={input.maxLength} className="field resize-y" />
        ) : (
          <input {...shared} {...input} className={`field ${suffix ? "pr-14" : ""}`} />
        )}
        {suffix && <span aria-hidden="true" className="text-muted pointer-events-none absolute top-1/2 right-4 -translate-y-1/2">{suffix}</span>}
      </div>
      <Problem name={name} message={error} />
    </div>
  );
}

export function TextField({ form, name, ...rest }: { form: Form; name: TextKey } & Omit<FieldProps, "name" | "value" | "onChange" | "error">) {
  return <Field {...rest} name={name} value={form.draft[name]} error={form.errors[name]} onChange={(value) => form.set({ [name]: value })} />;
}

type Choice = { id: string; label: string; text?: string; photo?: StackPhoto };

/** One choice from several. With photographs it becomes a set of 3D cards. */
export function Choices({ form, name, legend, hideLegend, options, columns }: {
  form: Form; name: TextKey; legend: string; hideLegend?: boolean; options: Choice[]; columns: string;
}) {
  const error = form.errors[name];
  return (
    <fieldset aria-describedby={error ? errorId(name) : undefined}>
      <legend className={hideLegend ? "sr-only" : "mb-3 font-medium"}>{legend}</legend>
      <div className={`grid gap-3 sm:gap-5 ${columns}`}>
        {options.map(({ id, label, text, photo }) => (
          <label key={id} data-tilt={photo ? "card" : undefined} className={`choice ${photo ? "choice-photo" : "choice-plain"}`}>
            <input
              type="radio" name={name} value={id} checked={form.draft[name] === id}
              onChange={() => form.set({ [name]: id })} className="choice-input"
            />
            {photo && (
              <span className="relative block aspect-4/5 overflow-hidden">
                <Image src={photo.image} alt="" fill sizes="(min-width: 64rem) 15rem, 45vw" className="choice-image object-cover" style={{ objectPosition: photo.position }} />
              </span>
            )}
            <span className="block px-3.5 py-3 sm:px-4">
              <span className="block font-medium">{label}</span>
              {text && <span className="text-muted mt-0.5 block text-[0.9375rem] leading-snug">{text}</span>}
            </span>
            <span className="choice-tick"><CheckIcon className="size-4" /></span>
          </label>
        ))}
      </div>
      <Problem name={name} message={error} />
    </fieldset>
  );
}

export function Tick({ form, name, children }: { form: Form; name: FlagKey; children: React.ReactNode }) {
  const error = form.errors[name];
  return (
    <div>
      <label className="flex cursor-pointer gap-3.5">
        <input
          type="checkbox" name={name} checked={form.draft[name]} aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId(name) : undefined}
          onChange={(event) => form.set({ [name]: event.target.checked })}
          className="tick mt-0.5"
        />
        <span className="max-w-[62ch]">{children}</span>
      </label>
      <Problem name={name} message={error} />
    </div>
  );
}
