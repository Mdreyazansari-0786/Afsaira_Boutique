"use client";

import { useRef, useState } from "react";
import { focusFirstError } from "@/components/account/send";
import { Button } from "@/components/ui/button";
import { Problem } from "@/components/ui/field";
import type { ActionName } from "@/lib/admin/shapes";
import { useAction } from "./use-action";

/** What a form with more than plain text fields needs: its answers, its problems and one way to send them. */
export function useSaveForm<T extends object>(action: ActionName, start: T) {
  const form = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState(start);
  const { run, busy, errors, saved, clear } = useAction(action);
  const set = (change: Partial<T>) => {
    setValues((now) => ({ ...now, ...change }));
    clear();
  };
  const save = async (data: Record<string, unknown>) => {
    if (!(await run(data))) focusFirstError(form.current);
  };
  /** The first problem in one part of the answers, such as every size at once. */
  const problem = (path: string) => errors[path] ?? Object.entries(errors).find(([name]) => name.startsWith(`${path}.`))?.[1];
  return { form, values, setValues, set, save, busy, saved, errors, problem };
}

type Props = { form: React.RefObject<HTMLFormElement | null>; onSave: () => void; busy: boolean; saved: boolean; error?: string; submit: string; children: React.ReactNode; className?: string };

export function SaveForm({ form, onSave, busy, saved, error, submit, children, className = "max-w-2xl" }: Props) {
  return (
    <form
      ref={form} noValidate className={`grid gap-7 ${className}`}
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) onSave();
      }}
    >
      {children}
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <Button type="submit" size="small" busy={busy}>{busy ? "Saving…" : submit}</Button>
        <p role="status" className="empty:hidden">{saved && !busy ? "Saved." : ""}</p>
        <div role="alert" className="basis-full empty:hidden">{error && <Problem name="form" message={error} />}</div>
      </div>
    </form>
  );
}

/** A named group of answers. */
export function Group({ legend, hint, problem, children }: { legend: string; hint?: string; problem?: string; children: React.ReactNode }) {
  return (
    <fieldset data-invalid={problem ? "" : undefined} tabIndex={problem ? -1 : undefined}>
      <legend className="font-medium">{legend}</legend>
      {hint && <p className="text-muted caption max-w-[62ch]">{hint}</p>}
      <div className="mt-3">{children}</div>
      <Problem name={legend} message={problem} />
    </fieldset>
  );
}

/** Several answers that can be on or off, such as sizes or days. */
export function Toggles<T extends string | number>({ options, chosen, onChange }: { options: readonly { value: T; label: string }[]; chosen: readonly T[]; onChange: (chosen: T[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(({ value, label }) => (
        <label key={value} className="toggle">
          <input type="checkbox" className="sr-only" checked={chosen.includes(value)} onChange={(event) => onChange(event.target.checked ? [...chosen, value] : chosen.filter((each) => each !== value))} />
          {label}
        </label>
      ))}
    </div>
  );
}
