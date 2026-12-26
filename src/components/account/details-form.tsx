"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Field, Problem } from "@/components/ui/field";
import { explain, focusFirstError, send } from "./send";

export function DetailsForm({ name, phone }: { name: string; phone: string }) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState({ name, phone });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"" | "busy" | "saved">("");
  const field = (key: keyof typeof values) => ({
    name: key,
    value: values[key],
    error: errors[key],
    onChange: (value: string) => {
      setValues((now) => ({ ...now, [key]: value }));
      setErrors({});
      setState("");
    },
  });
  return (
    <form
      ref={form} noValidate className="grid gap-6"
      onSubmit={async (event) => {
        event.preventDefault();
        if (state === "busy") return;
        setState("busy");
        const result = await send("/api/account/profile", "PUT", values);
        setState(result.ok ? "saved" : "");
        if (result.ok) return router.refresh();
        setErrors({ ...result.errors, form: explain(result.code) });
        focusFirstError(form.current);
      }}
    >
      <Field {...field("name")} label="Your name" autoComplete="name" maxLength={80} />
      <Field {...field("phone")} label="Mobile number" hint="Filled in for you on new enquiries." optional type="tel" inputMode="tel" autoComplete="tel" maxLength={20} />
      <div>
        <button type="submit" disabled={state === "busy"} className="btn cursor-pointer disabled:cursor-wait disabled:opacity-60">{state === "busy" ? "Saving…" : "Save"}</button>
        <div role="alert"><Problem name="form" message={errors.form} /></div>
        <p role="status" className="mt-3 empty:hidden">{state === "saved" ? "Saved." : ""}</p>
      </div>
    </form>
  );
}
