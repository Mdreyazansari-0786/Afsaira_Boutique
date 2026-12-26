"use client";

import { useId, useRef, useState } from "react";
import { focusFirstError } from "@/components/account/send";
import { errorId, Field, Problem } from "@/components/ui/field";
import type { ActionName } from "@/lib/admin/shapes";
import { useAction } from "./use-action";

type Options = Record<string, string>;
export type FormField = {
  /** A dot puts the answer inside a group: "values.bust". */
  name: string; label: string; start?: string; hint?: string; optional?: boolean; wide?: boolean; suffix?: string;
  type?: "text" | "email" | "tel" | "date" | "time" | "money" | "number"; rows?: number; min?: string; max?: string; maxLength?: number;
  options?: Options;
  /** Shown only while another answer has this value. */
  when?: [string, string];
};

type Props = {
  action: ActionName; fixed?: Record<string, unknown>; fields: FormField[]; submit: string; done?: string;
  /** Start empty again after saving, for forms that add something. */
  again?: boolean;
  /** Sends a fresh id with each new record, so a repeated press saves it once. */
  withId?: boolean;
  columns?: string;
};

export function SelectField({ id, name, label, value, options, error, onChange }: { id: string; name: string; label: string; value: string; options: Options; error?: string; onChange: (value: string) => void }) {
  return (
    <div>
      <label htmlFor={id} className="font-medium">{label}</label>
      <select
        id={id} name={name} value={value} onChange={(event) => onChange(event.target.value)} className="field mt-2 cursor-pointer"
        aria-invalid={error ? true : undefined} aria-describedby={error ? errorId(id) : undefined}
      >
        <option value="" disabled>Choose</option>
        {Object.entries(options).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
      </select>
      <Problem name={id} message={error} />
    </div>
  );
}

const startValues = (fields: FormField[]) => Object.fromEntries(fields.map((field) => [field.name, field.start ?? ""]));

/** A small form for one staff action, described by its fields. All checks happen on the server. */
export function ActionForm({ action, fixed, fields, submit, done = "Saved.", again, withId, columns = "sm:grid-cols-2" }: Props) {
  const prefix = useId();
  const form = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState<Record<string, string>>(() => startValues(fields));
  const [recordId, setRecordId] = useState("");
  const { run, busy, errors, saved, clear } = useAction(action);
  const shown = fields.filter(({ when }) => !when || values[when[0]] === when[1]);

  const send = async () => {
    const id = recordId || crypto.randomUUID();
    if (withId) setRecordId(id);
    const data: Record<string, unknown> = { ...fixed, ...(withId && { id }) };
    for (const { name } of fields) {
      const [group, key] = name.split(".");
      if (key) data[group as string] = { ...(data[group as string] as object), [key]: values[name] };
      else data[name] = values[name];
    }
    if (await run(data)) {
      setRecordId("");
      if (again) setValues(startValues(fields));
    } else focusFirstError(form.current);
  };

  return (
    <form
      ref={form} noValidate className="grid max-w-2xl gap-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (!busy) void send();
      }}
    >
      <div className={`grid gap-5 ${columns}`}>
        {shown.map(({ name, label, options, type, wide, rows, ...rest }) => {
          const shared = {
            id: `${prefix}${name}`, name, label, value: values[name] ?? "", error: errors[name],
            onChange: (value: string) => {
              setValues((now) => ({ ...now, [name]: value }));
              clear();
            },
          };
          if (options) return <SelectField key={name} {...shared} options={options} />;
          const money = type === "money";
          return (
            <Field
              key={name} {...shared} hint={rest.hint} optional={rest.optional} suffix={rest.suffix} min={rest.min} max={rest.max} maxLength={rest.maxLength} rows={rows}
              className={wide || rows ? "col-span-full" : ""} type={money || type === "number" ? "text" : type} inputMode={money ? "numeric" : type === "number" ? "decimal" : undefined} autoComplete="off"
            />
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <button type="submit" disabled={busy} className="btn btn-small cursor-pointer disabled:cursor-wait disabled:opacity-60">{busy ? "Saving…" : submit}</button>
        <p role="status" className="empty:hidden">{saved && !busy ? done : ""}</p>
        <div role="alert" className="basis-full empty:hidden">{errors.form && <Problem name={`${prefix}form`} message={errors.form} />}</div>
      </div>
    </form>
  );
}
