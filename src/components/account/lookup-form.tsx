"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field, Problem } from "@/components/ui/field";
import type { Tracking } from "@/lib/server/orders";
import { explain, focusFirstError, send } from "./send";

const notFound = "We found nothing with this reference and mobile number together. Check both and try again.";

/** Reference and mobile number: used to track an order and to add an enquiry to an account. */
export function LookupForm({ purpose, onFound }: { purpose: "track" | "claim"; onFound?: (tracking: Tracking, values: { reference: string; phone: string }) => void }) {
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
        if (result.ok) return onFound ? onFound(result.data.tracking as Tracking, values) : router.push(`/account/enquiries/${result.data.id}`);
        setErrors(
          Object.keys(result.errors).length
            ? result.errors
            : { form: explain(result.code, { "not-found": notFound, offline: "We could not reach the server. Check your connection and try again." }) },
        );
        focusFirstError(form.current);
      }}
    >
      <Field {...field("reference")} label="Reference" hint="You got it when you booked or ordered, such as AF-2K7MNPQ." autoComplete="off" maxLength={20} />
      <Field {...field("phone")} label="Mobile number" hint="The one you gave us then." type="tel" inputMode="tel" autoComplete="tel" maxLength={20} />
      <div>
        <Button type="submit" busy={busy}>
          {busy ? "Looking…" : purpose === "track" ? "Show progress" : "Add to my account"}
        </Button>
        <div role="alert"><Problem name="form" message={errors.form} /></div>
      </div>
    </form>
  );
}
