"use client";

export const errorId = (name: string) => `${name}-error`;
const hintId = (name: string) => `${name}-hint`;
const describe = (name: string, hint: unknown, error?: string) =>
  [hint ? hintId(name) : "", error ? errorId(name) : ""].filter(Boolean).join(" ") || undefined;

export function Problem({ name, message }: { name: string; message?: string }) {
  if (!message) return null;
  return <p id={errorId(name)} className="text-problem mt-1.5 text-[0.9375rem] font-medium">{message}</p>;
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
      {hint && <p id={hintId(id)} className="text-muted text-[0.9375rem]">{hint}</p>}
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
