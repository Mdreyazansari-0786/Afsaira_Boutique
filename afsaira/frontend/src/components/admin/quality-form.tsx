"use client";

import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { focusFirstError } from "@/components/account/send";
import { Checkbox, Field, Problem, SelectField } from "@/components/ui/field";
import { orderStages, qualityChecks, reworkStages, type QualityCheck } from "@/shared/orders/stages";
import { useAction } from "./use-action";

const ids = Object.keys(qualityChecks) as QualityCheck[];
const places = Object.fromEntries(reworkStages.map((stage) => [stage, orderStages[stage].label]));

/** Looks at a finished outfit point by point. It passes only when every point is right. */
export function QualityForm({ order }: { order: string }) {
  const prefix = useId();
  const form = useRef<HTMLFormElement>(null);
  const [checks, setChecks] = useState(() => Object.fromEntries(ids.map((id) => [id, false])) as Record<QualityCheck, boolean>);
  const [wrong, setWrong] = useState(false);
  const [note, setNote] = useState("");
  const [backTo, setBackTo] = useState("");
  const { run, busy, errors, clear } = useAction("order.quality");
  const look = (next: boolean) => { setWrong(next); clear(); };

  return (
    <form
      ref={form} noValidate className="grid max-w-2xl gap-6"
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        if (!(await run({ order, result: wrong ? "again" : "pass", checks, note, backTo: wrong ? backTo : "" }))) focusFirstError(form.current);
      }}
    >
      <fieldset className="grid gap-3.5">
        <legend className="mb-3.5">Tick what you have looked at and found right.</legend>
        {ids.map((id) => (
          <Checkbox key={id} id={`${prefix}${id}`} name={id} checked={checks[id]} error={errors[`checks.${id}`]} onChange={(on) => { setChecks((now) => ({ ...now, [id]: on })); clear(); }}>{qualityChecks[id]}</Checkbox>
        ))}
      </fieldset>
      {wrong && (
        <div className="grid gap-5 sm:grid-cols-2">
          <SelectField id={`${prefix}backTo`} name="backTo" label="Send it back to" value={backTo} options={places} error={errors.backTo} onChange={(value) => { setBackTo(value); clear(); }} />
          <Field id={`${prefix}note`} name="note" label="What has to be done again?" rows={3} maxLength={500} value={note} error={errors.note} onChange={(value) => { setNote(value); clear(); }} className="col-span-full" />
        </div>
      )}
      <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
        <Button type="submit" size="small" busy={busy}>{busy ? "Saving…" : wrong ? "Send it back" : "It passes"}</Button>
        <button type="button" disabled={busy} onClick={() => look(!wrong)} className="min-h-11 cursor-pointer"><span className="stitch-link" data-on="">{wrong ? "Go back to the checks" : "Something is not right"}</span></button>
        <div role="alert" className="basis-full empty:hidden">{errors.form && <Problem name={`${prefix}form`} message={errors.form} />}</div>
      </div>
    </form>
  );
}
