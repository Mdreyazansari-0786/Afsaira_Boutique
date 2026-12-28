"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { explain, focusFirstError, send } from "@/components/account/send";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Problem } from "@/components/ui/field";

const empty = { name: "", email: "", phone: "", text: "" };

/** A question for the store. It is kept for the staff, who answer by email or phone. */
export function QuestionForm() {
  const form = useRef<HTMLFormElement>(null);
  const id = useRef("");
  const [values, setValues] = useState(empty);
  const [consent, setConsent] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"" | "busy" | "sent">("");
  const field = (name: keyof typeof empty) => ({
    name, value: values[name], error: errors[name],
    onChange: (value: string) => {
      setValues((now) => ({ ...now, [name]: value }));
      setErrors((now) => ({ ...now, [name]: "", form: "" }));
    },
  });

  if (state === "sent") {
    return <div role="status"><p className="display-3">We have your question.</p><p className="text-muted mt-3">We answer by email, or by phone if you gave us a number.</p></div>;
  }
  return (
    <form
      ref={form} noValidate className="grid gap-6 sm:grid-cols-2"
      onSubmit={async (event) => {
        event.preventDefault();
        if (state === "busy") return;
        setState("busy");
        setErrors({});
        // Kept until it has arrived, so that pressing twice never sends it twice
        id.current ||= crypto.randomUUID();
        const company = form.current?.querySelector<HTMLInputElement>("[name=company]")?.value ?? "";
        const result = await send("/api/contact", "POST", { id: id.current, ...values, consent, company });
        setState(result.ok ? "sent" : "");
        if (result.ok) return;
        setErrors({ ...result.errors, form: explain(result.code) });
        focusFirstError(form.current);
      }}
    >
      <Field {...field("name")} label="Name" autoComplete="name" maxLength={80} />
      <Field {...field("phone")} label="Mobile number" optional type="tel" inputMode="tel" autoComplete="tel" maxLength={20} />
      <Field {...field("email")} label="Email" type="email" inputMode="email" autoComplete="email" maxLength={120} className="sm:col-span-2" />
      <Field {...field("text")} label="Your question" rows={5} maxLength={1500} className="sm:col-span-2" />
      <div className="sm:col-span-2">
        <Checkbox name="consent" checked={consent} error={errors.consent} onChange={(on) => { setConsent(on); setErrors((now) => ({ ...now, consent: "", form: "" })); }}>
          AFSAIRA may use these details to answer me, as the <Link href="/privacy" className="underline underline-offset-4">Privacy Policy</Link> explains.
        </Checkbox>
      </div>
      <div aria-hidden="true" className="absolute -left-[200vw]"><label>Company<input type="text" name="company" tabIndex={-1} autoComplete="off" /></label></div>
      <div className="sm:col-span-2">
        <Button type="submit" busy={state === "busy"}>{state === "busy" ? "Sending…" : "Send"}</Button>
        <div role="alert"><Problem name="form" message={errors.form} /></div>
      </div>
    </form>
  );
}
