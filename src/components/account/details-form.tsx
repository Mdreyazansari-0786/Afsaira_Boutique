"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Problem } from "@/components/ui/field";
import { explain, focusFirstError, send } from "./send";

export function DetailsForm({ name, phone, agreed: before }: { name: string; phone: string; agreed: boolean }) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState({ name, phone });
  const [agreed, setAgreed] = useState(false);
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
        const result = await send("/api/account/profile", "PUT", agreed ? { ...values, agreed } : values);
        setState(result.ok ? "saved" : "");
        if (result.ok) return router.refresh();
        setErrors({ ...result.errors, form: explain(result.code) });
        focusFirstError(form.current);
      }}
    >
      <Field {...field("name")} label="Your name" autoComplete="name" maxLength={80} />
      <Field {...field("phone")} label="Mobile number" hint="Filled in for you on new enquiries." optional type="tel" inputMode="tel" autoComplete="tel" maxLength={20} />
      {!before && (
        <Checkbox id="agreed" checked={agreed} error={errors.agreed} onChange={(on) => { setAgreed(on); setErrors({}); }}>
          I am 18 or older, and I agree to AFSAIRA keeping these details for my account, as the{" "}
          <Link href="/privacy" target="_blank" className="underline underline-offset-4">Privacy Policy<span className="sr-only"> (opens in a new tab)</span></Link> explains.
        </Checkbox>
      )}
      <div>
        <Button type="submit" busy={state === "busy"}>{state === "busy" ? "Saving…" : "Save"}</Button>
        <div role="alert"><Problem name="form" message={errors.form} /></div>
        <p role="status" className="mt-3 empty:hidden">{state === "saved" ? "Saved." : ""}</p>
      </div>
    </form>
  );
}
