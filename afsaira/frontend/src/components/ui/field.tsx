"use client";

import { CheckIcon } from "./icons";

export const errorId = (name: string) => `${name}-error`;
const hintId = (name: string) => `${name}-hint`;
const describe = (name: string, hint: unknown, error?: string) =>
  [hint ? hintId(name) : "", error ? errorId(name) : ""].filter(Boolean).join(" ") || undefined;

export function Problem({ name, message }: { name: string; message?: string }) {
  if (!message) return null;
  return <p id={errorId(name)} className="text-problem caption mt-1.5 font-medium">{message}</p>;
}

export type FieldProps = {
  /** Needed when a page has several fields of the same name. */
  id?: string; name: string; label: string; value: string; onChange: (value: string) => void;
  hint?: string; error?: string; optional?: boolean; suffix?: string; rows?: number; className?: string;
} & Pick<React.ComponentProps<"input">, "type" | "inputMode" | "autoComplete" | "maxLength" | "min" | "max" | "placeholder" | "disabled">;

export function Field({ name, id = name, label, value, onChange, hint, error, optional, suffix, rows, className = "", ...input }: FieldProps) {
  const shared = {
    id, name, value, "aria-invalid": error ? true : undefined, "aria-describedby": describe(id, hint, error),
    onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(event.target.value),
  } as const;
  return (
    <div className={className}>
      <label htmlFor={id} className="font-medium">
        {label}
        {optional && <span className="text-muted font-normal"> (optional)</span>}
      </label>
      {hint && <p id={hintId(id)} className="text-muted caption">{hint}</p>}
      <div className="relative mt-2">
        {rows ? (
          <textarea {...shared} rows={rows} maxLength={input.maxLength} className="field resize-y" />
        ) : (
          <input {...shared} {...input} className={`field ${suffix ? "pr-14" : ""}`} />
        )}
        {suffix && <span aria-hidden="true" className="text-muted pointer-events-none absolute top-1/2 right-4 -translate-y-1/2">{suffix}</span>}
      </div>
      <Problem name={id} message={error} />
    </div>
  );
}

type SelectProps = { id?: string; name: string; label: string; value: string; options: Record<string, string>; error?: string; onChange: (value: string) => void; className?: string };

export function SelectField({ name, id = name, label, value, options, error, onChange, className = "" }: SelectProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className="font-medium">{label}</label>
      <select
        id={id} name={name} value={value} onChange={(event) => onChange(event.target.value)} className="field field-select mt-2"
        aria-invalid={error ? true : undefined} aria-describedby={describe(id, undefined, error)}
      >
        <option value="" disabled>Choose</option>
        {Object.entries(options).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </select>
      <Problem name={id} message={error} />
    </div>
  );
}

type CheckboxProps = { id?: string; name?: string; checked: boolean; error?: string; onChange: (checked: boolean) => void; disabled?: boolean; children: React.ReactNode };

export function Checkbox({ name, id = name ?? "", checked, error, onChange, disabled, children }: CheckboxProps) {
  return (
    <div>
      <label className="flex cursor-pointer gap-3.5">
        <input
          type="checkbox" name={name} checked={checked} disabled={disabled} onChange={(event) => onChange(event.target.checked)} className="tick mt-0.5"
          aria-invalid={error ? true : undefined} aria-describedby={describe(id, undefined, error)}
        />
        <span className="max-w-[62ch]">{children}</span>
      </label>
      <Problem name={id} message={error} />
    </div>
  );
}

type ChoiceProps = {
  name: string; value: string; checked: boolean; onChange: () => void; label: string; text?: string; invalid?: boolean;
  /** Above the words, for choices shown as photographs. */
  picture?: React.ReactNode;
};

/** One of several answers, shown as a card. Put a group of them inside a <fieldset>. */
export function ChoiceCard({ name, value, checked, onChange, label, text, invalid, picture }: ChoiceProps) {
  return (
    <label data-tilt={picture ? "card" : undefined} className={`choice ${picture ? "choice-photo" : "choice-plain"}`}>
      <input type="radio" name={name} value={value} checked={checked} data-invalid={invalid ? "" : undefined} onChange={onChange} className="choice-input" />
      {picture && <span className="choice-frame relative block overflow-hidden">{picture}</span>}
      <span className="block px-3.5 py-3 sm:px-4">
        <span className="block font-medium">{label}</span>
        {text && <span className="text-muted caption mt-0.5 block leading-snug">{text}</span>}
      </span>
      <span className="choice-tick"><CheckIcon className="size-4" /></span>
    </label>
  );
}
