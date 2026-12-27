"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { ChoiceCard, Field, Problem } from "@/components/ui/field";
import { dayTimes } from "@/lib/enquiry/options";
import { todayInIndia } from "@/lib/enquiry/schema";
import { appointmentPurposes } from "@/lib/orders/stages";
import { explain, focusFirstError, send } from "./send";

const empty = { purpose: "", date: "", time: "", where: "", note: "" };

export function AppointmentForm({ phone }: { phone: string }) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState({ ...empty, phone });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"" | "busy" | "sent">("");

  const change = (name: string, value: string) => {
    setValues((now) => ({ ...now, [name]: value }));
    setErrors((now) => ({ ...now, [name]: "", form: "" }));
    setState("");
  };
  const choices = (name: "purpose" | "time", legend: string, options: Record<string, string | { label: string; text: string }>, columns: string) => (
    <fieldset aria-describedby={errors[name] ? `${name}-error` : undefined}>
      <legend className="mb-3 font-medium">{legend}</legend>
      <div className={`grid gap-3 ${columns}`}>
        {Object.entries(options).map(([id, option]) => (
          <ChoiceCard
            key={id} name={name} value={id} checked={values[name] === id} invalid={Boolean(errors[name])} onChange={() => change(name, id)}
            {...(typeof option === "string" ? { label: option } : option)}
          />
        ))}
      </div>
      <Problem name={name} message={errors[name]} />
    </fieldset>
  );

  return (
    <form
      ref={form} noValidate className="grid gap-8"
      onSubmit={async (event) => {
        event.preventDefault();
        if (state === "busy") return;
        setState("busy");
        setErrors({});
        const result = await send("/api/account/appointments", "POST", values);
        if (result.ok) {
          setValues({ ...empty, phone: values.phone });
          setState("sent");
          return router.refresh();
        }
        setState("");
        setErrors({ ...result.errors, form: explain(result.code, { "too-many-open": "Three of your requests are still waiting for us. Cancel one, or wait for our answer." }) });
        focusFirstError(form.current);
      }}
    >
      {choices("purpose", "What is it for?", appointmentPurposes, "sm:grid-cols-3")}
      <Field name="date" label="Day that suits you" type="date" min={todayInIndia()} value={values.date} error={errors.date} onChange={(v) => change("date", v)} className="max-w-xs" />
      {choices("time", "Time of day", dayTimes, "sm:grid-cols-3")}
      <Field name="where" label="Where are you?" hint="Your area and city. We confirm the place together with the time." optional={values.purpose !== "measurement"} autoComplete="street-address" maxLength={200} value={values.where} error={errors.where} onChange={(v) => change("where", v)} />
      <Field name="phone" label="Mobile number" hint="We contact you here to confirm." type="tel" inputMode="tel" autoComplete="tel" maxLength={20} value={values.phone} error={errors.phone} onChange={(v) => change("phone", v)} className="max-w-xs" />
      <Field name="note" label="Anything we should know" optional rows={3} maxLength={500} value={values.note} error={errors.note} onChange={(v) => change("note", v)} />
      <div>
        <Button type="submit" busy={state === "busy"}>{state === "busy" ? "Sending…" : "Ask for this day"}</Button>
        <div role="alert"><Problem name="form" message={errors.form} /></div>
        <p role="status" className="mt-3 empty:hidden">{state === "sent" ? "We have your request. It is booked once we confirm it." : ""}</p>
      </div>
    </form>
  );
}

export function CancelAppointment({ id, what }: { id: string; what: string }) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [step, setStep] = useState<"" | "sure" | "busy">("");
  const [problem, setProblem] = useState("");
  const button = "min-h-11 cursor-pointer";

  if (step === "") {
    return <button type="button" className={`${button} text-muted justify-self-start`} onClick={() => setStep("sure")}><span className="stitch-link" data-on="">Cancel<span className="sr-only"> {what}</span></span></button>;
  }
  const busy = step === "busy" || refreshing;
  return (
    <div className="flex flex-wrap items-center gap-x-5">
      <button
        type="button" disabled={busy} className={`${button} font-medium`} autoFocus
        onClick={async () => {
          setStep("busy");
          const result = await send("/api/account/appointments", "DELETE", { id });
          setStep("sure");
          if (!result.ok) return setProblem(explain(result.code, { "not-found": "This appointment can no longer be cancelled here. Please contact us." }));
          startRefresh(() => router.refresh());
        }}
      >
        <span className="stitch-link" data-on="">{busy ? "Cancelling…" : "Yes, cancel it"}</span>
      </button>
      <button type="button" disabled={busy} className={button} onClick={() => setStep("")}><span className="stitch-link" data-on="">Keep it</span></button>
      <p role="alert" className="text-problem basis-full empty:hidden">{problem}</p>
    </div>
  );
}
