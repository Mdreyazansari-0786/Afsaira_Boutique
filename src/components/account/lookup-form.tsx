"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Field, Problem } from "@/components/ui/field";
import type { Tracking } from "@/lib/server/orders";
import { explain, focusFirstError, send } from "./send";

const notFound = "We found nothing with this reference and mobile number together. Check both and try again.";

/** Reference and mobile number: used to track an order and to add an enquiry to an account. */
export function LookupForm({ purpose, onFound }: { purpose: "track" | "claim"; onFound?: (tracking: Tracking) => void }) {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState({ reference: "", phone: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const field = (name: keyof typeof values) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (value: string) => {
      setValues((now) => ({ ...now, [name]: value }));
      setErrors({});
    },
  });

  return (
    <form
      ref={form} noValidate className="grid gap-6"
      onSubmit={async (event) => {
        event.preventDefault();
        if (busy) return;
        setBusy(true);
        setErrors({});
        const result = await send(purpose === "track" ? "/api/track" : "/api/account/claim", "POST", values);
        setBusy(false);
        if (result.ok) return onFound ? onFound(result.data.tracking as Tracking) : router.push(`/account/enquiries/${result.data.id}`);
        setErrors(
          Object.keys(result.errors).length
            ? result.errors
            : { form: explain(result.code, { "not-found": notFound, offline: "We could not reach the server. Check your connection and try again." }) },
        );
        focusFirstError(form.current);
      }}
    >
      <Field {...field("reference")} label="Reference" hint="You got it when you sent the enquiry, such as AF-2K7MNPQ." autoComplete="off" maxLength={20} />
      <Field {...field("phone")} label="Mobile number" hint="The one on the enquiry." type="tel" inputMode="tel" autoComplete="tel" maxLength={20} />
      <div>
        <button type="submit" disabled={busy} className="btn cursor-pointer disabled:cursor-wait disabled:opacity-60">
          {busy ? "Looking…" : purpose === "track" ? "Show progress" : "Add to my account"}
        </button>
        <div role="alert"><Problem name="form" message={errors.form} /></div>
      </div>
    </form>
  );
}
