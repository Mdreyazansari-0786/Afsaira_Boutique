"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Field, Problem } from "@/components/ui/field";
import type { Address } from "@/lib/orders/schema";
import type { QuotationView } from "@/lib/server/orders";
import { explain, focusFirstError, send } from "./send";

type Choice = "approve" | "changes" | "decline";
type Props = {
  enquiry: string; quotation: QuotationView; address: Omit<Address, "phone"> & { phone: string }; emailVerified: boolean;
  /** Amounts and dates already in words, so server and browser always agree. */
  words: { total: string; advance: string | null; online: boolean };
};

const messages = {
  unverified: "Please confirm your email first. The link is in the message we sent you.",
  changed: "This quotation has changed or was already answered. Reload the page to see the latest.",
  expired: "This quotation has passed its last day. Ask for changes and we will send a new one.",
  "not-found": "This quotation is no longer available. Reload the page to see the latest.",
};

/** Approve, ask for changes, or decline. Nothing is assumed: the page reloads its facts from the server afterwards. */
export function QuotationPanel({ enquiry, quotation, address, emailVerified, words }: Props) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [choice, setChoice] = useState<Choice | null>(null);
  const [parcel, setParcel] = useState(address);
  const [note, setNote] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const waiting = busy || refreshing;

  const open = (next: Choice) => {
    setChoice(next);
    setErrors({});
    requestAnimationFrame(() => form.current?.querySelector<HTMLElement>("h3")?.focus());
  };

  const submit = async () => {
    if (!choice || waiting) return;
    setBusy(true);
    setErrors({});
    const ids = { enquiry, quotation: quotation.id };
    const body =
      choice === "approve"
        ? { answer: choice, ...ids, total: quotation.total, address: parcel, agreed }
        : { answer: choice, ...ids, note };
    const result = await send("/api/account/quotation", "POST", body);
    setBusy(false);
    if (result.ok) return startRefresh(() => router.refresh());
    setErrors({ ...result.errors, form: explain(result.code, messages) });
    focusFirstError(form.current);
  };

  const parcelField = (name: keyof typeof parcel) => ({
    name: `address.${name}`,
    value: parcel[name],
    error: errors[`address.${name}`],
    onChange: (value: string) => {
      setParcel((now) => ({ ...now, [name]: value }));
      setErrors((now) => ({ ...now, [`address.${name}`]: "", form: "" }));
    },
  });

  return (
    <div className="mt-10">
      {!choice && (
        <>
          <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
            {!quotation.expired && (
              <button type="button" onClick={() => open("approve")} disabled={!emailVerified} className="btn cursor-pointer disabled:cursor-not-allowed disabled:opacity-55">
                Approve this quotation
              </button>
            )}
            <button type="button" onClick={() => open("changes")} className="min-h-11 cursor-pointer font-medium"><span className="stitch-link" data-on="">Ask for changes</span></button>
            <button type="button" onClick={() => open("decline")} className="text-muted min-h-11 cursor-pointer"><span className="stitch-link" data-on="">Decline</span></button>
          </div>
          {!emailVerified && !quotation.expired && <p className="text-muted mt-3">To approve, first confirm your email with the link we sent you. Then reload this page.</p>}
        </>
      )}

      {choice && (
        <form
          ref={form} noValidate className="border-gold grid max-w-2xl gap-6 border border-dashed p-5 sm:p-8"
          onSubmit={(event) => {
            event.preventDefault();
            void submit();
          }}
        >
          <h3 tabIndex={-1} className="display-3 outline-none">
            {choice === "approve" ? `Approve ${words.total}` : choice === "changes" ? "What should we change?" : "Decline this quotation?"}
          </h3>

          {choice === "approve" && (
            <>
              <p>Where should we send the finished outfit?</p>
              <div className="grid gap-6 sm:grid-cols-2">
                <Field {...parcelField("name")} label="Name for the parcel" autoComplete="shipping name" maxLength={80} />
                <Field {...parcelField("phone")} label="Mobile for the delivery" type="tel" inputMode="tel" autoComplete="shipping tel" maxLength={20} />
                <Field {...parcelField("line1")} label="House number and street" autoComplete="shipping address-line1" maxLength={120} className="sm:col-span-2" />
                <Field {...parcelField("line2")} label="Area or landmark" optional autoComplete="shipping address-line2" maxLength={120} className="sm:col-span-2" />
                <Field {...parcelField("city")} label="City or town" autoComplete="shipping address-level2" maxLength={60} />
                <Field {...parcelField("state")} label="State" autoComplete="shipping address-level1" maxLength={60} />
                <Field {...parcelField("pincode")} label="PIN code" inputMode="numeric" autoComplete="shipping postal-code" maxLength={6} />
              </div>
              <div>
                <label className="flex cursor-pointer gap-3.5">
                  <input
                    type="checkbox" className="tick mt-0.5" checked={agreed} aria-invalid={errors.agreed ? true : undefined} aria-describedby={errors.agreed ? "agreed-error" : undefined}
                    onChange={(event) => {
                      setAgreed(event.target.checked);
                      setErrors((now) => ({ ...now, agreed: "", form: "" }));
                    }}
                  />
                  <span>
                    I approve this quotation of {words.total} and agree to the{" "}
                    <Link href="/terms" target="_blank" className="underline underline-offset-4">Terms<span className="sr-only"> (opens in a new tab)</span></Link>.
                  </span>
                </label>
                <Problem name="agreed" message={errors.agreed} />
              </div>
              <p className="text-muted">
                {!words.advance ? "You pay nothing now, and no advance is needed." : words.online ? `You pay nothing yet. Once you have approved, you can pay the advance of ${words.advance} here. We start work after that.` : `You pay nothing on this page. We contact you to arrange the advance of ${words.advance}, and start work after that.`}
              </p>
            </>
          )}

          {choice !== "approve" && (
            <Field
              name="note" label={choice === "changes" ? "Your changes" : "Your reason"} optional={choice === "decline"} rows={4} maxLength={1000} value={note} error={errors.note}
              hint={choice === "changes" ? "For example a simpler border, another fabric or a lower price." : "It helps us do better."}
              onChange={(value) => {
                setNote(value);
                setErrors({});
              }}
            />
          )}

          <div>
            <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
              <button type="submit" disabled={waiting} className="btn cursor-pointer disabled:cursor-wait disabled:opacity-60">
                {waiting ? "Saving…" : choice === "approve" ? "Approve and order" : choice === "changes" ? "Send my changes" : "Decline"}
              </button>
              <button type="button" disabled={waiting} onClick={() => setChoice(null)} className="min-h-11 cursor-pointer font-medium"><span className="stitch-link" data-on="">Go back</span></button>
            </div>
            <div role="alert"><Problem name="form" message={errors.form} /></div>
          </div>
        </form>
      )}
    </div>
  );
}
