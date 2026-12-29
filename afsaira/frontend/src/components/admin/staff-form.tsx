"use client";

import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { focusFirstError } from "@/components/account/send";
import { Checkbox, errorId, Field, Problem, SelectField } from "@/components/ui/field";
import { areaIds, areas, type Area } from "@/shared/admin/areas";
import { useAction } from "./use-action";

type Props = { email?: string; role?: string; areas?: Area[] };

/** Gives someone access, or changes what they may open. */
export function StaffForm({ email: known, role: startRole = "staff", areas: startAreas = [] }: Props) {
  const prefix = useId();
  const form = useRef<HTMLFormElement>(null);
  const [email, setEmail] = useState(known ?? "");
  const [role, setRole] = useState(startRole);
  const [chosen, setChosen] = useState<Area[]>(startAreas);
  const { run, busy, errors, saved, clear } = useAction("staff.add");
  return (
    <form
      ref={form} noValidate className="grid max-w-2xl gap-5"
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        if (!(await run({ email: email.trim(), role, areas: role === "owner" ? [] : chosen }))) return focusFirstError(form.current);
        if (!known) {
          setEmail("");
          setChosen([]);
        }
      }}
    >
      <div className="grid gap-5 sm:grid-cols-2">
        {!known && <Field id={`${prefix}email`} name="email" label="Email of their account" type="email" autoComplete="off" maxLength={120} value={email} error={errors.email} onChange={(value) => { setEmail(value); clear(); }} />}
        <SelectField id={`${prefix}role`} name="role" label="Access" value={role} options={{ staff: "Staff: only the areas below", owner: "Owner: everything, and staff access" }} error={errors.role} onChange={(value) => { setRole(value); clear(); }} />
      </div>
      {role === "staff" && (
        <fieldset aria-describedby={errors.areas ? errorId(`${prefix}areas`) : undefined}>
          <legend className="mb-3 font-medium">May open</legend>
          <div className="grid gap-3">
            {areaIds.map((area) => (
              <Checkbox key={area} checked={chosen.includes(area)} onChange={(on) => { setChosen((now) => (on ? [...now, area] : now.filter((a) => a !== area))); clear(); }}>
                {areas[area].label}<span className="text-muted caption block">{areas[area].text}</span>
              </Checkbox>
            ))}
          </div>
          <Problem name={`${prefix}areas`} message={errors.areas} />
        </fieldset>
      )}
      <div className="flex flex-wrap items-center gap-x-5">
        <Button type="submit" size="small" busy={busy}>{busy ? "Saving…" : known ? "Save access" : "Give access"}</Button>
        <p role="status">{saved && !busy ? "Saved." : ""}</p>
        <div role="alert" className="basis-full"><Problem name={`${prefix}form`} message={errors.form} /></div>
      </div>
    </form>
  );
}
